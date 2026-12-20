import { createClient, getAuthUser } from "@/lib/supabase/server"
import { getSurveyMeta, getVasFirstQuestions } from "@/lib/survey-meta"
import {
  ALERT_CONFIG,
  addDays,
  buildSnapshots,
  computeAlerts,
  dayKey,
  diffDays,
  makeContext,
  parseDbTs,
  patientsNeedingAttention,
  weekStart,
  type AlertInput,
  type LogRow,
  type PatientAlert,
  type PatientRow,
  type ProgramRow,
  type ProgramSurveyRow,
  type SurveyResponseRow,
  type UnreadMessageRow,
} from "@/lib/analytics/alerts"

/**
 * Dane pulpitu „Dziś”: KPI, alerty, ostatnia aktywność, kończące się programy.
 *
 * Jedna fala równoległych zapytań (RLS klienta klinicysty), reszta liczona w pamięci.
 * PostgREST oddaje maks. 1000 wierszy, więc duże tabele czytamy stronami (`fetchAll`).
 * Logi tylko z ostatnich `ALERT_CONFIG.logWindowDays` dni.
 */

export type DashboardKpis = {
  activePatients: number
  /** Średnie wykonanie planu z 7 dni wśród aktywnych pacjentów (null = brak danych). */
  avgAdherence7d: number | null
  /** Liczba pacjentów, z których policzono średnią. */
  adherenceSample: number
  /** Sesje = dni, w których pacjent ćwiczył (pacjent × dzień), od poniedziałku. */
  sessionsThisWeek: number
  sessionsLastWeek: number
  patientsNeedingAttention: number
  alertsTotal: number
}

export type ActivityItem = {
  id: string
  kind: "session" | "survey"
  patientId: string
  patientName: string
  at: string
  title: string
  detail?: string
  pain: number | null
}

export type EndingProgram = {
  programId: string
  patientId: string
  patientName: string
  programName: string
  endDay: string
  daysLeft: number
  hasFollowUp: boolean
  adherencePct: number | null
}

export type DashboardData = {
  today: string
  kpis: DashboardKpis
  alerts: PatientAlert[]
  activity: ActivityItem[]
  endingSoon: EndingProgram[]
  config: typeof ALERT_CONFIG
  /** Czas liczenia (ms) — do diagnostyki. */
  timings: { queriesMs: number; computeMs: number }
}

const PAGE = 1000

type PageResult<T> = { data: T[] | null; error: { message: string } | null; count?: number | null }

/** Czyta wszystkie strony zapytania. Pierwsza strona zwraca `count`, kolejne idą równolegle. */
async function fetchAll<T>(query: (from: number, to: number, withCount: boolean) => PromiseLike<PageResult<T>>): Promise<T[]> {
  const first = await query(0, PAGE - 1, true)
  if (first.error) throw new Error(first.error.message)
  const rows = first.data ?? []
  const total = first.count ?? rows.length
  if (total <= rows.length) return rows
  const rest = await Promise.all(
    Array.from({ length: Math.ceil((total - PAGE) / PAGE) }, (_, i) => query((i + 1) * PAGE, (i + 2) * PAGE - 1, false))
  )
  for (const r of rest) {
    if (r.error) throw new Error(r.error.message)
    rows.push(...(r.data ?? []))
  }
  return rows
}

type ProgramQueryRow = Omit<ProgramRow, "item_count" | "surveys"> & {
  patient_program_items: { count: number }[] | null
  patient_program_surveys: ProgramSurveyRow[] | null
}

type Db = Awaited<ReturnType<typeof createClient>>

/** Pulpit zalogowanego klinicysty (RLS). null = brak sesji. */
export async function getDashboardData(now: Date = new Date()): Promise<DashboardData | null> {
  const user = await getAuthUser()
  if (!user) return null
  return loadDashboard(await createClient(), user.id, now)
}

/** Właściwe liczenie — klient i klinicysta podane z zewnątrz (łatwiej sprawdzić na danych). */
export async function loadDashboard(supabase: Db, practitionerId: string, now: Date = new Date()): Promise<DashboardData> {
  const user = { id: practitionerId }
  const ctx = makeContext(now)
  const { today, config } = ctx

  // Logi od początku okna (północ czasu polskiego ≈ dzień wcześniej w UTC — bierzemy zapas, przycinamy niżej).
  const windowStart = addDays(today, -(config.logWindowDays - 1))
  const logsSince = `${addDays(windowStart, -1)}T00:00:00`
  // Programy: trwające, przyszłe i te, które skończyły się w okresie „program_ended”.
  const programsSince = addDays(today, -config.endedLookbackDays)

  const t0 = performance.now()
  const [patients, programs, logs, unread, responses, vasFirstQuestion] = await Promise.all([
    fetchAll<PatientRow>((from, to, withCount) =>
      supabase
        .from("patients")
        .select("id, first_name, last_name, last_seen_at, created_at", withCount ? { count: "exact" } : undefined)
        .eq("practitioner_id", user.id)
        .is("archived_at", null)
        .order("id")
        .range(from, to)
    ),
    fetchAll<ProgramQueryRow>((from, to, withCount) =>
      supabase
        .from("patient_programs")
        .select(
          "id, patient_id, name, status, start_date, end_date, created_at, updated_at, sessions_per_week, patient_program_items(count), patient_program_surveys(id, survey_id, schedule, custom_interval_days)",
          withCount ? { count: "exact" } : undefined
        )
        .eq("practitioner_id", user.id)
        .or(`end_date.is.null,end_date.gte.${programsSince}`)
        .order("id")
        .range(from, to)
    ),
    fetchAll<LogRow>((from, to, withCount) =>
      supabase
        .from("patient_exercise_logs")
        .select("patient_id, program_id, program_item_id, logged_at, pain_after", withCount ? { count: "exact" } : undefined)
        .gte("logged_at", logsSince)
        .order("id")
        .range(from, to)
    ),
    fetchAll<UnreadMessageRow>((from, to, withCount) =>
      supabase
        .from("messages")
        .select("patient_id, created_at", withCount ? { count: "exact" } : undefined)
        .eq("practitioner_id", user.id)
        .eq("sender_type", "patient")
        .is("read_at", null)
        .is("deleted_at", null)
        .order("id")
        .range(from, to)
    ),
    // Odpowiedzi z okna (VAS, feed) + wszystkie odpowiedzi na przypisane ankiety (termin kolejnej).
    fetchAll<SurveyResponseRow>((from, to, withCount) =>
      supabase
        .from("patient_survey_responses")
        .select("patient_id, survey_id, program_survey_id, completed_at, answers", withCount ? { count: "exact" } : undefined)
        .or(`completed_at.gte.${logsSince},program_survey_id.not.is.null`)
        .order("id")
        .range(from, to)
    ),
    getVasFirstQuestions(user.id),
  ])

  const programRows: ProgramRow[] = programs.map(({ patient_program_items, patient_program_surveys, ...p }) => ({
    ...p,
    item_count: patient_program_items?.[0]?.count ?? 0,
    surveys: patient_program_surveys ?? [],
  }))

  const surveyIds = [...new Set([...programRows.flatMap((p) => p.surveys.map((s) => s.survey_id)), ...responses.map((r) => r.survey_id)])]
  const surveyMeta = await getSurveyMeta(user.id, surveyIds)
  const queriesMs = performance.now() - t0

  const t1 = performance.now()
  const input: AlertInput = {
    patients,
    programs: programRows,
    logs: logs.filter((l) => dayKey(parseDbTs(l.logged_at), config.timeZone) >= windowStart),
    unread,
    responses,
    vasFirstQuestion,
    surveyNames: new Map([...surveyMeta.values()].map((s) => [s.id, s.name])),
  }
  const snapshots = buildSnapshots(input, ctx)
  const alerts = computeAlerts(snapshots, input, ctx)

  // ─── KPI ───
  const active = [...snapshots.values()].filter((s) => s.running.length > 0)
  const withAdh = active.filter((s) => s.adherence.pct !== null)
  const thisWeek = weekStart(today)
  const lastWeek = addDays(thisWeek, -7)
  let sessionsThisWeek = 0
  let sessionsLastWeek = 0
  for (const s of snapshots.values()) {
    for (const d of s.logDays) {
      if (d >= thisWeek) sessionsThisWeek++
      else if (d >= lastWeek) sessionsLastWeek++
    }
  }
  const kpis: DashboardKpis = {
    activePatients: active.length,
    avgAdherence7d: withAdh.length
      ? Math.round(withAdh.reduce((sum, s) => sum + (s.adherence.pct ?? 0), 0) / withAdh.length)
      : null,
    adherenceSample: withAdh.length,
    sessionsThisWeek,
    sessionsLastWeek,
    patientsNeedingAttention: patientsNeedingAttention(alerts),
    alertsTotal: alerts.length,
  }

  // ─── Ostatnia aktywność (7 dni): sesje = pacjent × program × dzień, plus kwestionariusze ───
  const feedFrom = addDays(today, -6)
  const programById = new Map(programRows.map((p) => [p.id, p]))
  const sessions = new Map<string, { patientId: string; programId: string; day: string; items: Set<string>; pain: number | null; last: Date }>()
  for (const l of input.logs) {
    const at = parseDbTs(l.logged_at)
    const day = dayKey(at, config.timeZone)
    if (day < feedFrom || !snapshots.has(l.patient_id)) continue
    const k = `${l.patient_id}|${l.program_id}|${day}`
    let s = sessions.get(k)
    if (!s) sessions.set(k, (s = { patientId: l.patient_id, programId: l.program_id, day, items: new Set(), pain: null, last: at }))
    s.items.add(l.program_item_id ?? l.logged_at)
    if (l.pain_after !== null) s.pain = Math.max(s.pain ?? 0, l.pain_after)
    if (at > s.last) s.last = at
  }
  const activity: ActivityItem[] = [...sessions.entries()].map(([k, s]) => {
    const prog = programById.get(s.programId)
    const total = prog?.item_count ?? 0
    const n = s.items.size
    return {
      id: `session:${k}`,
      kind: "session",
      patientId: s.patientId,
      patientName: snapshots.get(s.patientId)!.name,
      at: s.last.toISOString(),
      title: total ? `Wykonał ${Math.min(n, total)} z ${total} ćwiczeń` : `Wykonał ${n} ćwiczeń`,
      detail: prog?.name,
      pain: s.pain,
    }
  })
  for (const r of responses) {
    const at = parseDbTs(r.completed_at)
    if (dayKey(at, config.timeZone) < feedFrom || !snapshots.has(r.patient_id)) continue
    const qid = vasFirstQuestion.get(r.survey_id)
    const vas = qid && r.answers && typeof r.answers === "object" ? Number((r.answers as Record<string, unknown>)[qid]) : NaN
    activity.push({
      id: `survey:${r.patient_id}:${r.completed_at}`,
      kind: "survey",
      patientId: r.patient_id,
      patientName: snapshots.get(r.patient_id)!.name,
      at: at.toISOString(),
      title: "Wypełnił kwestionariusz",
      detail: surveyMeta.get(r.survey_id)?.name,
      pain: Number.isFinite(vas) ? vas : null,
    })
  }
  activity.sort((a, b) => b.at.localeCompare(a.at))

  // ─── Programy kończące się w ciągu N dni ───
  const endingSoon: EndingProgram[] = []
  for (const s of active) {
    for (const p of s.running) {
      if (!p.endDay) continue
      const left = diffDays(p.endDay, today)
      if (left > config.endingSoonDays) continue
      endingSoon.push({
        programId: p.id,
        patientId: s.patient.id,
        patientName: s.name,
        programName: p.name,
        endDay: p.endDay,
        daysLeft: left,
        hasFollowUp:
          s.upcoming.length > 0 || s.running.some((o) => o.id !== p.id && (o.endDay === null || o.endDay > p.endDay!)),
        adherencePct: s.adherence.pct,
      })
    }
  }
  endingSoon.sort((a, b) => a.endDay.localeCompare(b.endDay) || a.patientName.localeCompare(b.patientName, "pl"))

  return {
    today,
    kpis,
    alerts,
    activity: activity.slice(0, 15),
    endingSoon,
    config,
    timings: { queriesMs: Math.round(queriesMs), computeMs: Math.round(performance.now() - t1) },
  }
}
