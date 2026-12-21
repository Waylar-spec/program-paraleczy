/**
 * Raporty i eksport — obliczenia po stronie serwera.
 *
 * Każda funkcja dostaje klienta serwisowego i id zalogowanego klinicysty; WSZYSTKIE zapytania
 * są zawężone do jego pacjentów/programów (practitioner_id), bo klient serwisowy omija RLS.
 * Wywołujący musi sam sprawdzić sesję (getAuthUser) i przekazać user.id — nigdy wartość z adresu.
 *
 * Definicje (do ujednolicenia z lib/analytics/adherence.ts i outcomes.ts):
 * - Zaangażowanie = wykonane ćwiczenia / zaplanowane, liczone jako pary (ćwiczenie × dzień).
 *   Program nie ma zapisanej częstotliwości, więc zakładamy program codzienny.
 *   Dni liczą się od startu do końca programu, w obrębie okna. Strefa czasowa: Europe/Warsaw.
 * - Ból = pain_after z dziennika ćwiczeń (0–10) + pierwsze pytanie kwestionariusza VAS.
 */
import { patientEngagement, type EngagementLog, type EngagementProgram } from "./engagement"
import type { SupabaseClient } from "@supabase/supabase-js"
import { isSurveyDue, type SurveySchedule } from "@/lib/survey-due"
import { getVasFirstQuestions } from "@/lib/survey-meta"
import {
  DAY_MS,
  DEFAULT_SORT,
  ENGAGEMENT_COLUMNS,
  PAIN_COLUMNS,
  SURVEY_COLUMNS,
  dateTimeCsv,
  dayKey,
  fileSlug,
  isoUtc,
  rowsToCsv,
  scheduleLabel,
  sortRows,
  toCsv,
  toDate,
  type ClinicReport,
  type ClinicReportKind,
  type ClinicReportParams,
  type HighPainRow,
  type LowEngagementRow,
  type SortDir,
  type UnfilledSurveyRow,
} from "@/lib/analytics/reports-shared"

type Sb = SupabaseClient

// ─── Pomocnicze ───────────────────────────────────────────────────────────────

const PAGE = 1000 // limit wierszy PostgREST na jedno zapytanie

type PageResult = PromiseLike<{ data: unknown; error: { message: string } | null }>

/** Pobiera wszystkie strony wyniku (Supabase zwraca max 1000 wierszy naraz). */
async function fetchAll<T>(build: (from: number, to: number) => PageResult): Promise<T[]> {
  const out: T[] = []
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await build(from, from + PAGE - 1)
    if (error) throw new Error(error.message)
    const rows = (data ?? []) as T[]
    out.push(...rows)
    if (rows.length < PAGE) break
  }
  return out
}

function chunk<T>(arr: T[], size = 100): T[][] {
  const out: T[][] = []
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size))
  return out
}

function one<T>(v: T | T[] | null | undefined): T | null {
  if (Array.isArray(v)) return v[0] ?? null
  return v ?? null
}

const round1 = (n: number) => Math.round(n * 10) / 10
const avg = (xs: number[]) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : null)

/** Kolejne dni (YYYY-MM-DD, czas polski) od `from` do `to` włącznie. */
function daysBetween(from: string, to: string): string[] {
  const out: string[] = []
  // południe UTC — zmiana czasu nie przesuwa dnia
  for (let t = Date.parse(`${from}T12:00:00Z`), end = Date.parse(`${to}T12:00:00Z`); t <= end; t += DAY_MS) {
    out.push(new Date(t).toISOString().slice(0, 10))
  }
  return out
}

function shiftDay(day: string, delta: number): string {
  return new Date(Date.parse(`${day}T12:00:00Z`) + delta * DAY_MS).toISOString().slice(0, 10)
}

function mondayOf(day: string): string {
  const dow = new Date(`${day}T12:00:00Z`).getUTCDay() // 0 = niedziela
  return shiftDay(day, -((dow + 6) % 7))
}

type ProgramRow = {
  id: string
  patient_id: string
  name: string
  status: string
  start_date: string
  end_date: string | null
  patient_program_items: { id: string }[] | null
}

type EngProgramRow = {
  id: string
  patient_id: string
  name: string
  status: string
  start_date: string
  end_date: string | null
  updated_at: string | null
  sessions_per_week: number | null
  patient_program_items: { count: number }[] | null
}

type LogRow = {
  patient_id: string
  program_id: string
  program_item_id: string | null
  logged_at: string
  pain_after: number | null
}

/** Dni programu w danym zbiorze dni (start i koniec włącznie). */
function programDays(p: { start_date: string; end_date: string | null }, days: string[]): string[] {
  const s = dayKey(p.start_date)
  const e = p.end_date ? dayKey(p.end_date) : null
  return days.filter((d) => d >= s && (!e || d <= e))
}

/** Wykonane / zaplanowane pary (ćwiczenie × dzień) dla jednego programu. */
function programAdherence(itemIds: string[], days: string[], logs: LogRow[]) {
  const items = new Set(itemIds)
  const daySet = new Set(days)
  const pairs = new Set<string>()
  const active = new Set<string>()
  for (const l of logs) {
    const d = dayKey(l.logged_at)
    if (!daySet.has(d)) continue
    active.add(d)
    if (l.program_item_id && items.has(l.program_item_id)) pairs.add(`${l.program_item_id}|${d}`)
  }
  const expected = items.size * days.length
  return { done: Math.min(pairs.size, expected), expected, activeDays: active }
}

function personName(p: { first_name: string; last_name: string } | null | undefined) {
  return p ? `${p.first_name} ${p.last_name}`.trim() : "—"
}

/** Ankiety VAS w danym okresie: pacjent → [{ at, value }] */
async function vasResponses(sb: Sb, practitionerId: string, sinceIso: string, patientId?: string) {
  const firstQ = await getVasFirstQuestions(practitionerId)
  const out: { patient_id: string; at: string; value: number }[] = []
  if (!firstQ.size) return out
  const rows = await fetchAll<{ patient_id: string; survey_id: string; answers: Record<string, unknown>; completed_at: string }>(
    (from, to) => {
      let q = sb
        .from("patient_survey_responses")
        .select("id, patient_id, survey_id, answers, completed_at, patients!inner(practitioner_id)")
        .eq("patients.practitioner_id", practitionerId)
        .in("survey_id", [...firstQ.keys()])
        .gte("completed_at", sinceIso)
      if (patientId) q = q.eq("patient_id", patientId)
      return q.order("id").range(from, to)
    }
  )
  for (const r of rows) {
    const qid = firstQ.get(r.survey_id)
    const value = qid ? Number(r.answers?.[qid]) : NaN
    if (Number.isFinite(value)) out.push({ patient_id: r.patient_id, at: isoUtc(r.completed_at), value })
  }
  return out
}

// ─── Kwestionariusze: zaległości ──────────────────────────────────────────────

type AssignmentRow = {
  id: string
  survey_id: string
  program_id: string
  schedule: SurveySchedule
  custom_interval_days: number | null
}

/** Ile wypełnień przepadło i od kiedy kwestionariusz czeka — null, gdy nic nie zalega. */
export function surveyBacklog(
  a: { schedule: SurveySchedule; custom_interval_days: number | null },
  program: { start_date: string; end_date: string | null; status: string },
  lastResponseAt: string | null,
  now: Date
): { missed: number; dueSince: string } | null {
  const due = isSurveyDue(
    {
      schedule: a.schedule,
      custom_interval_days: a.custom_interval_days,
      last_response_at: lastResponseAt ? isoUtc(lastResponseAt) : null,
      program_end_date: program.end_date ? isoUtc(program.end_date) : null,
      program_status: program.status,
    },
    now
  )
  if (!due) return null

  const start = toDate(program.start_date).getTime()
  const end = program.end_date ? toDate(program.end_date).getTime() : null
  const last = lastResponseAt ? toDate(lastResponseAt).getTime() : null
  const t = now.getTime()

  const interval =
    a.schedule === "weekly" ? 7 : a.schedule === "custom" && a.custom_interval_days && a.custom_interval_days > 0 ? a.custom_interval_days : null

  if (interval) {
    const step = interval * DAY_MS
    const cap = end !== null ? Math.min(t, end) : t
    if (last !== null) {
      return { missed: Math.max(1, Math.floor((cap - last) / step)), dueSince: new Date(last + step).toISOString() }
    }
    return { missed: Math.max(1, Math.floor((cap - start) / step) + 1), dueSince: new Date(start).toISOString() }
  }
  if (a.schedule === "on_end" && end !== null) {
    return { missed: 1, dueSince: new Date(end - 7 * DAY_MS).toISOString() }
  }
  return { missed: 1, dueSince: new Date(start).toISOString() }
}

// ─── Raport kliniki ───────────────────────────────────────────────────────────

export async function buildClinicReport(
  sb: Sb,
  practitionerId: string,
  params: ClinicReportParams,
  now: Date = new Date()
): Promise<ClinicReport> {
  const t0 = Date.now()
  const today = dayKey(now)
  // Pełne dni: od (dziś − N) do wczoraj
  const windowDays = daysBetween(shiftDay(today, -params.windowDays), shiftDay(today, -1))
  const windowFirst = windowDays[0]
  const sinceIso = new Date(Date.parse(`${windowFirst}T00:00:00Z`) - DAY_MS).toISOString() // zapas na strefę
  // Programy, które mogły trwać w oknie albo niedawno się skończyły (kwestionariusz „na końcu”)
  const programsFrom = [windowFirst, shiftDay(today, -14)].sort()[0]

  const [patients, programs, logs, assignments, vas, engRows] = await Promise.all([
    fetchAll<{ id: string; first_name: string; last_name: string }>((f, t) =>
      sb
        .from("patients")
        .select("id, first_name, last_name")
        .eq("practitioner_id", practitionerId)
        .is("archived_at", null)
        .order("id")
        .range(f, t)
    ),
    fetchAll<ProgramRow>((f, t) =>
      sb
        .from("patient_programs")
        .select("id, patient_id, name, status, start_date, end_date, patient_program_items(id)")
        .eq("practitioner_id", practitionerId)
        .eq("status", "active")
        .or(`end_date.is.null,end_date.gte.${programsFrom}`)
        .order("id")
        .range(f, t)
    ),
    fetchAll<LogRow>((f, t) =>
      sb
        .from("patient_exercise_logs")
        .select("id, patient_id, program_id, program_item_id, logged_at, pain_after, patient_programs!inner(practitioner_id)")
        .eq("patient_programs.practitioner_id", practitionerId)
        .gte("logged_at", sinceIso)
        .order("id")
        .range(f, t)
    ),
    fetchAll<AssignmentRow>((f, t) =>
      sb
        .from("patient_program_surveys")
        .select("id, survey_id, program_id, schedule, custom_interval_days, patient_programs!inner(practitioner_id)")
        .eq("patient_programs.practitioner_id", practitionerId)
        .order("id")
        .range(f, t)
    ),
    vasResponses(sb, practitionerId, sinceIso),
    // Zaangażowanie liczymy po pacjencie: także programy zamknięte w trakcie okna (poprzednia faza)
    fetchAll<EngProgramRow>((f, t) =>
      sb
        .from("patient_programs")
        .select("id, patient_id, name, status, start_date, end_date, updated_at, sessions_per_week, patient_program_items(count)")
        .eq("practitioner_id", practitionerId)
        .in("status", ["active", "completed"])
        .or(`end_date.is.null,end_date.gte.${windowFirst}`)
        .order("id")
        .range(f, t)
    ),
  ])

  for (const l of logs) l.logged_at = isoUtc(l.logged_at)
  const patientById = new Map(patients.map((p) => [p.id, p]))
  const programById = new Map(programs.map((p) => [p.id, p]))
  const windowSet = new Set(windowDays)

  const logsByProgram = new Map<string, LogRow[]>()
  for (const l of logs) {
    const arr = logsByProgram.get(l.program_id) ?? []
    arr.push(l)
    logsByProgram.set(l.program_id, arr)
  }

  // ── Niskie zaangażowanie (na pacjenta, wspólna definicja: engagement.ts) ─────
  const yesterday = windowDays[windowDays.length - 1]
  const engByPatient = new Map<string, { programs: EngagementProgram[]; running: string[] }>()
  for (const p of engRows) {
    if (!patientById.has(p.patient_id)) continue
    const itemCount = p.patient_program_items?.[0]?.count ?? 0
    if (!itemCount) continue // np. „Kwestionariusze” — program bez ćwiczeń
    const startDay = dayKey(p.start_date)
    let endDay = p.end_date ? dayKey(p.end_date) : null
    if (p.status === "completed" && p.updated_at) {
      const closed = dayKey(isoUtc(p.updated_at))
      endDay = endDay && endDay < closed ? endDay : closed
    }
    const agg = engByPatient.get(p.patient_id) ?? { programs: [], running: [] }
    agg.programs.push({ id: p.id, startDay, endDay, itemCount, sessionsPerWeek: p.sessions_per_week ?? null })
    if (p.status === "active" && startDay <= today && (!endDay || endDay >= today)) agg.running.push(p.name)
    engByPatient.set(p.patient_id, agg)
  }
  const engagementAgg = new Map<string, { done: number; expected: number; activeDays: number; names: string[] }>()
  for (const [patientId, a] of engByPatient) {
    if (!a.running.length) continue // tylko pacjenci w trakcie terapii
    const engLogs: EngagementLog[] = []
    for (const p of a.programs) {
      for (const l of logsByProgram.get(p.id) ?? []) engLogs.push({ programId: p.id, itemId: l.program_item_id ?? `log:${l.logged_at}`, day: dayKey(l.logged_at) })
    }
    const e = patientEngagement(a.programs, engLogs, windowFirst, yesterday, today)
    if (e.planned < 2 || e.pct === null) continue // program dopiero ruszył — dajemy pacjentowi czas
    engagementAgg.set(patientId, { done: e.done, expected: e.planned, activeDays: e.activeDays, names: a.running })
  }

  const lowIds: string[] = []
  const engagementDraft: LowEngagementRow[] = []
  for (const [patientId, a] of engagementAgg) {
    const pct = a.expected ? Math.round(Math.min(1, a.done / a.expected) * 100) : 0
    if (pct >= params.adherenceThreshold) continue
    lowIds.push(patientId)
    engagementDraft.push({
      patientId,
      patientName: personName(patientById.get(patientId)),
      programNames: a.names.join(", "),
      adherencePct: pct,
      done: a.done,
      expected: a.expected,
      activeDays: a.activeDays,
      windowDays: windowDays.length,
      lastActivityAt: null,
    })
  }

  // Ostatnia aktywność (także sprzed okna) — jedno zapytanie na pacjenta z listy, po 25 naraz
  const lastActivity = new Map<string, string>()
  for (const ids of chunk(lowIds, 25)) {
    const res = await Promise.all(
      ids.map((id) =>
        sb
          .from("patient_exercise_logs")
          .select("logged_at, patient_programs!inner(practitioner_id)")
          .eq("patient_programs.practitioner_id", practitionerId)
          .eq("patient_id", id)
          .order("logged_at", { ascending: false })
          .limit(1)
      )
    )
    res.forEach((r, i) => {
      const at = (r.data?.[0] as { logged_at?: string } | undefined)?.logged_at
      if (at) lastActivity.set(ids[i], isoUtc(at))
    })
  }
  const engagement = engagementDraft.map((r) => ({ ...r, lastActivityAt: lastActivity.get(r.patientId) ?? null }))

  // ── Wysoki ból ──────────────────────────────────────────────────────────────
  const painByPatient = new Map<string, { at: string; value: number }[]>()
  const addPain = (patientId: string, at: string, value: number) => {
    if (!patientById.has(patientId) || !windowSet.has(dayKey(at))) return
    const arr = painByPatient.get(patientId) ?? []
    arr.push({ at, value })
    painByPatient.set(patientId, arr)
  }
  for (const l of logs) if (l.pain_after !== null) addPain(l.patient_id, l.logged_at, l.pain_after)
  for (const v of vas) addPain(v.patient_id, v.at, v.value)

  const windowStartMs = Date.parse(`${windowFirst}T00:00:00Z`)
  const windowMid = windowStartMs + (windowDays.length * DAY_MS) / 2
  const pain: HighPainRow[] = []
  for (const [patientId, pts] of painByPatient) {
    pts.sort((a, b) => a.at.localeCompare(b.at))
    const values = pts.map((p) => p.value)
    const mean = avg(values)!
    const last = pts[pts.length - 1]
    if (mean < params.painThreshold && last.value < params.painThreshold) continue
    const first = avg(pts.filter((p) => toDate(p.at).getTime() < windowMid).map((p) => p.value))
    const second = avg(pts.filter((p) => toDate(p.at).getTime() >= windowMid).map((p) => p.value))
    pain.push({
      patientId,
      patientName: personName(patientById.get(patientId)),
      avgPain: round1(mean),
      maxPain: Math.max(...values),
      lastPain: last.value,
      lastPainAt: last.at,
      ratings: values.length,
      trend: first !== null && second !== null ? round1(second - first) : null,
    })
  }

  // ── Niewypełnione kwestionariusze ──────────────────────────────────────────
  const liveAssignments = assignments.filter((a) => {
    const p = programById.get(a.program_id)
    return p && patientById.has(p.patient_id)
  })
  const lastResponse = new Map<string, string>()
  for (const ids of chunk(liveAssignments.map((a) => a.id))) {
    const rows = await fetchAll<{ program_survey_id: string; completed_at: string }>((f, t) =>
      sb
        .from("patient_survey_responses")
        .select("id, program_survey_id, completed_at")
        .in("program_survey_id", ids)
        .order("id")
        .range(f, t)
    )
    for (const r of rows) {
      const at = isoUtc(r.completed_at)
      const prev = lastResponse.get(r.program_survey_id)
      if (!prev || at > prev) lastResponse.set(r.program_survey_id, at)
    }
  }
  const surveyNames = await surveyNameMap(sb, practitionerId, liveAssignments.map((a) => a.survey_id))

  const surveys: UnfilledSurveyRow[] = []
  for (const a of liveAssignments) {
    const p = programById.get(a.program_id)!
    const last = lastResponse.get(a.id) ?? null
    const backlog = surveyBacklog(a, p, last, now)
    if (!backlog) continue
    surveys.push({
      assignmentId: a.id,
      patientId: p.patient_id,
      patientName: personName(patientById.get(p.patient_id)),
      surveyName: surveyNames.get(a.survey_id) ?? "Kwestionariusz",
      programName: p.name,
      schedule: scheduleLabel(a.schedule, a.custom_interval_days),
      missedCount: backlog.missed,
      dueSince: backlog.dueSince,
      lastResponseAt: last,
    })
  }

  return {
    params,
    generatedAt: now.toISOString(),
    durationMs: Date.now() - t0,
    surveys: sortRows(surveys, SURVEY_COLUMNS, DEFAULT_SORT.kwestionariusze.key, DEFAULT_SORT.kwestionariusze.dir),
    engagement: sortRows(engagement, ENGAGEMENT_COLUMNS, DEFAULT_SORT.zaangazowanie.key, DEFAULT_SORT.zaangazowanie.dir),
    pain: sortRows(pain, PAIN_COLUMNS, DEFAULT_SORT.bol.key, DEFAULT_SORT.bol.dir),
  }
}

/** Nazwy ankiet: globalne (practitioner_id NULL) + własne klinicysty — jak lib/survey-meta. */
async function surveyNameMap(sb: Sb, practitionerId: string, ids: string[]) {
  const unique = [...new Set(ids)]
  const map = new Map<string, string>()
  for (const part of chunk(unique)) {
    const { data } = await sb
      .from("surveys")
      .select("id, name")
      .in("id", part)
      .or(`practitioner_id.eq.${practitionerId},practitioner_id.is.null`)
    for (const s of data ?? []) map.set(s.id, s.name)
  }
  return map
}

export function clinicReportCsv(report: ClinicReport, kind: ClinicReportKind, sortKey?: string, dir?: SortDir) {
  const def = DEFAULT_SORT[kind]
  const k = sortKey ?? def.key
  const d = dir ?? def.dir
  switch (kind) {
    case "kwestionariusze":
      return rowsToCsv(sortRows(report.surveys, SURVEY_COLUMNS, k, d), SURVEY_COLUMNS)
    case "zaangazowanie":
      return rowsToCsv(sortRows(report.engagement, ENGAGEMENT_COLUMNS, k, d), ENGAGEMENT_COLUMNS)
    case "bol":
      return rowsToCsv(sortRows(report.pain, PAIN_COLUMNS, k, d), PAIN_COLUMNS)
  }
}

// ─── Raport postępów pacjenta ─────────────────────────────────────────────────

export const PATIENT_PERIOD_OPTIONS = [14, 30, 90, 180, 0] as const // 0 = cały okres

export type ExerciseReport = {
  itemId: string
  name: string
  bodyPart: string | null
  params: string
  notes: string | null
  daysDone: number
  programDays: number
  completionPct: number | null
  lastDoneAt: string | null
}

export type ProgramReport = {
  id: string
  name: string
  statusLabel: string
  running: boolean
  startDate: string
  endDate: string | null
  adherencePct: number | null
  done: number
  expected: number
  activeDays: number
  exercises: ExerciseReport[]
}

export type ProtocolReport = {
  id: string
  name: string
  statusLabel: string
  startDate: string
  weekNumber: number
  totalWeeks: number | null
  notes: string | null
  phases: { name: string; durationWeeks: number; state: "done" | "current" | "next" }[]
}

export type PainDay = { date: string; session?: number; survey?: number }
export type PainWeek = { weekStart: string; avg: number; min: number; max: number; n: number }

export type SurveyResultReport = {
  id: string
  surveyName: string
  completedAt: string
  score: number | null
  maxScore: number | null
  answered: number
}

export type SurveyAssignmentReport = {
  id: string
  surveyName: string
  programName: string
  schedule: string
  lastResponseAt: string | null
  due: boolean
}

export type PatientReport = {
  patient: {
    id: string
    firstName: string
    lastName: string
    birthYear: number | null
    gender: string | null
    createdAt: string
    lastSeenAt: string | null
  }
  practitioner: {
    first_name: string
    last_name: string
    practice_name: string | null
    practice_address: string | null
    practice_city: string | null
    practice_postal_code: string | null
    logo_url: string | null
  } | null
  period: { days: number; from: string; to: string; dayCount: number }
  summary: {
    adherencePct: number | null
    done: number
    expected: number
    activeDays: number
    lastActivityAt: string | null
    painRatings: number
    avgPain: number | null
    painFirstWeek: number | null
    painLastWeek: number | null
    surveysCompleted: number
  }
  programs: ProgramReport[]
  protocols: ProtocolReport[]
  pain: { daily: PainDay[]; weekly: PainWeek[] }
  surveys: { assignments: SurveyAssignmentReport[]; results: SurveyResultReport[] }
  generatedAt: string
  durationMs: number
}

const SIDE_LABELS: Record<string, string> = { left: "lewa strona", right: "prawa strona", both: "obie strony" }

function formatDuration(sec: number) {
  if (sec < 60) return `${sec} s`
  const m = Math.floor(sec / 60)
  const s = sec % 60
  return s ? `${m} min ${s} s` : `${m} min`
}

function exerciseParams(i: {
  sets: number | null
  reps: number | null
  duration_seconds: number | null
  side: string | null
  ex: { default_sets: number | null; default_reps: number | null; default_duration_seconds: number | null } | null
}) {
  const sets = i.sets ?? i.ex?.default_sets
  const reps = i.reps ?? i.ex?.default_reps
  const dur = i.duration_seconds ?? i.ex?.default_duration_seconds
  const parts: string[] = []
  if (sets && reps) parts.push(`${sets} × ${reps}`)
  else if (sets) parts.push(`${sets} serie`)
  else if (reps) parts.push(`${reps} powt.`)
  if (dur) parts.push(formatDuration(dur))
  if (i.side && SIDE_LABELS[i.side]) parts.push(SIDE_LABELS[i.side])
  return parts.join(" · ")
}

function programStatus(p: { status: string; end_date: string | null }, today: string) {
  if (p.status === "completed") return { label: "Zakończony", running: false }
  if (p.status !== "active") return { label: p.status, running: false }
  if (p.end_date && dayKey(p.end_date) < today) return { label: "Po terminie", running: false }
  return { label: "Aktywny", running: true }
}

type PatientProgramFull = ProgramRow & {
  created_at: string
  patient_program_items:
    | {
        id: string
        order: number
        sets: number | null
        reps: number | null
        duration_seconds: number | null
        side: string | null
        notes: string | null
        exercises:
          | { name: string; body_part: string | null; default_sets: number | null; default_reps: number | null; default_duration_seconds: number | null }
          | { name: string; body_part: string | null; default_sets: number | null; default_reps: number | null; default_duration_seconds: number | null }[]
          | null
      }[]
    | null
}

/**
 * Raport postępów jednego pacjenta. `days` = 0 → od startu pierwszego programu.
 * Zwraca null, gdy pacjent nie należy do klinicysty.
 */
export async function buildPatientReport(
  sb: Sb,
  practitionerId: string,
  patientId: string,
  days: number,
  now: Date = new Date()
): Promise<PatientReport | null> {
  const t0 = Date.now()
  const today = dayKey(now)

  const { data: patient } = await sb
    .from("patients")
    .select("id, first_name, last_name, birth_year, gender, created_at, last_seen_at")
    .eq("id", patientId)
    .eq("practitioner_id", practitionerId)
    .maybeSingle()
  if (!patient) return null

  const [{ data: practitioner }, { data: programsRaw }, { data: protocolsRaw }] = await Promise.all([
    sb
      .from("practitioners")
      .select("first_name, last_name, practice_name, practice_address, practice_city, practice_postal_code, logo_url")
      .eq("id", practitionerId)
      .maybeSingle(),
    sb
      .from("patient_programs")
      .select(`
        id, patient_id, name, status, start_date, end_date, created_at, updated_at, sessions_per_week,
        patient_program_items(id, order, sets, reps, duration_seconds, side, notes,
          exercises(name, body_part, default_sets, default_reps, default_duration_seconds))
      `)
      .eq("patient_id", patientId)
      .eq("practitioner_id", practitionerId)
      .order("created_at", { ascending: false }),
    sb
      .from("patient_protocols")
      .select(`
        id, status, start_date, current_phase_id, custom_name, notes,
        rehabilitation_protocols(name, total_weeks, protocol_phases(id, order, name, duration_weeks))
      `)
      .eq("patient_id", patientId)
      .eq("practitioner_id", practitionerId)
      .order("created_at", { ascending: false }),
  ])

  const programs = (programsRaw ?? []) as unknown as PatientProgramFull[]
  const programIds = programs.map((p) => p.id)

  // Okres raportu
  const earliest = programs.length
    ? programs.map((p) => dayKey(p.start_date)).sort()[0]
    : dayKey(patient.created_at)
  const from = days > 0 ? shiftDay(today, -(days - 1)) : earliest < today ? earliest : today
  const periodDays = daysBetween(from, today)
  const sinceIso = new Date(Date.parse(`${from}T00:00:00Z`) - DAY_MS).toISOString()

  const [logs, vas, assignmentsRaw, responsesRaw, lastLogRes] = await Promise.all([
    programIds.length
      ? fetchAll<LogRow>((f, t) =>
          sb
            .from("patient_exercise_logs")
            .select("id, patient_id, program_id, program_item_id, logged_at, pain_after")
            .eq("patient_id", patientId)
            .in("program_id", programIds)
            .gte("logged_at", sinceIso)
            .order("id")
            .range(f, t)
        )
      : Promise.resolve([] as LogRow[]),
    vasResponses(sb, practitionerId, sinceIso, patientId),
    programIds.length
      ? sb
          .from("patient_program_surveys")
          .select("id, survey_id, program_id, schedule, custom_interval_days")
          .in("program_id", programIds)
      : Promise.resolve({ data: [] as AssignmentRow[] }),
    sb
      .from("patient_survey_responses")
      .select("id, survey_id, program_survey_id, answers, completed_at, patients!inner(practitioner_id)")
      .eq("patient_id", patientId)
      .eq("patients.practitioner_id", practitionerId)
      .order("completed_at", { ascending: false })
      .limit(500),
    programIds.length
      ? sb
          .from("patient_exercise_logs")
          .select("logged_at")
          .eq("patient_id", patientId)
          .in("program_id", programIds)
          .order("logged_at", { ascending: false })
          .limit(1)
      : Promise.resolve({ data: [] as { logged_at: string }[] }),
  ])

  for (const l of logs) l.logged_at = isoUtc(l.logged_at)
  const periodSet = new Set(periodDays)
  const inPeriod = logs.filter((l) => periodSet.has(dayKey(l.logged_at)))
  // Dzisiejszy dzień liczymy do zaplanowanych tylko, gdy pacjent już coś dziś zrobił
  const didToday = inPeriod.some((l) => dayKey(l.logged_at) === today)
  const adherenceDays = didToday ? periodDays : periodDays.filter((d) => d !== today)

  const logsByProgram = new Map<string, LogRow[]>()
  for (const l of inPeriod) {
    const arr = logsByProgram.get(l.program_id) ?? []
    arr.push(l)
    logsByProgram.set(l.program_id, arr)
  }

  // ── Programy i ćwiczenia ────────────────────────────────────────────────────
  const programReports: ProgramReport[] = []
  for (const p of programs) {
    const items = [...(p.patient_program_items ?? [])].sort((a, b) => a.order - b.order)
    const pDaysAll = programDays(p, periodDays)
    const status = programStatus(p, today)
    if (!pDaysAll.length && !status.running) continue // program poza okresem raportu
    const pDays = programDays(p, adherenceDays)
    const progLogs = logsByProgram.get(p.id) ?? []
    const r = programAdherence(items.map((i) => i.id), pDays, progLogs)

    const exercises: ExerciseReport[] = items.map((i) => {
      const ex = one(i.exercises)
      const itemLogs = progLogs.filter((l) => l.program_item_id === i.id)
      const doneDays = new Set(itemLogs.map((l) => dayKey(l.logged_at)).filter((d) => pDays.includes(d)))
      const lastDone = itemLogs.map((l) => l.logged_at).sort().pop() ?? null
      return {
        itemId: i.id,
        name: ex?.name ?? "Ćwiczenie",
        bodyPart: ex?.body_part ?? null,
        params: exerciseParams({ ...i, ex }),
        notes: i.notes,
        daysDone: doneDays.size,
        programDays: pDays.length,
        completionPct: pDays.length ? Math.round((doneDays.size / pDays.length) * 100) : null,
        lastDoneAt: lastDone,
      }
    })

    programReports.push({
      id: p.id,
      name: p.name,
      statusLabel: status.label,
      running: status.running,
      startDate: p.start_date,
      endDate: p.end_date,
      adherencePct: r.expected ? Math.round((r.done / r.expected) * 100) : null,
      done: r.done,
      expected: r.expected,
      activeDays: r.activeDays.size,
      exercises,
    })
  }
  programReports.sort((a, b) => Number(b.running) - Number(a.running) || b.startDate.localeCompare(a.startDate))

  // Wynik pacjenta w okresie — dni treningowe, wszystkie programy razem (engagement.ts)
  const engPrograms: EngagementProgram[] = []
  for (const p of programs as (typeof programs[number] & { updated_at?: string | null; sessions_per_week?: number | null })[]) {
    const itemCount = (p.patient_program_items ?? []).length
    if (!itemCount || p.status === "paused") continue
    let endDay = p.end_date ? dayKey(p.end_date) : null
    if (p.status === "completed" && p.updated_at) {
      const closed = dayKey(isoUtc(p.updated_at))
      endDay = endDay && endDay < closed ? endDay : closed
    }
    engPrograms.push({ id: p.id, startDay: dayKey(p.start_date), endDay, itemCount, itemIds: (p.patient_program_items ?? []).map((i) => i.id), sessionsPerWeek: p.sessions_per_week ?? null })
  }
  const engSummary = patientEngagement(
    engPrograms,
    inPeriod.map((l) => ({ programId: l.program_id, itemId: l.program_item_id, day: dayKey(l.logged_at) })),
    periodDays[0],
    today,
    today,
  )

  // ── Protokoły ───────────────────────────────────────────────────────────────
  type ProtoRow = {
    id: string
    status: string
    start_date: string
    current_phase_id: string | null
    custom_name: string | null
    notes: string | null
    rehabilitation_protocols:
      | { name: string; total_weeks: number | null; protocol_phases: { id: string; order: number; name: string; duration_weeks: number }[] | null }
      | { name: string; total_weeks: number | null; protocol_phases: { id: string; order: number; name: string; duration_weeks: number }[] | null }[]
      | null
  }
  const protocols: ProtocolReport[] = ((protocolsRaw ?? []) as unknown as ProtoRow[]).map((pp) => {
    const proto = one(pp.rehabilitation_protocols)
    const phases = [...(proto?.protocol_phases ?? [])].sort((a, b) => a.order - b.order)
    const currentIdx = phases.findIndex((ph) => ph.id === pp.current_phase_id)
    const sumWeeks = phases.reduce((s, ph) => s + (ph.duration_weeks ?? 0), 0)
    return {
      id: pp.id,
      name: pp.custom_name || proto?.name || "Protokół",
      statusLabel: pp.status === "active" ? "W trakcie" : pp.status === "completed" ? "Zakończony" : pp.status,
      startDate: pp.start_date,
      weekNumber: Math.max(1, Math.floor((now.getTime() - toDate(pp.start_date).getTime()) / (7 * DAY_MS)) + 1),
      totalWeeks: proto?.total_weeks ?? (sumWeeks || null),
      notes: pp.notes,
      phases: phases.map((ph, idx) => ({
        name: ph.name,
        durationWeeks: ph.duration_weeks,
        state: currentIdx < 0 ? "next" : idx < currentIdx ? "done" : idx === currentIdx ? "current" : "next",
      })),
    }
  })

  // ── Ból ─────────────────────────────────────────────────────────────────────
  const byDay = new Map<string, { sum: number; n: number; survey?: number }>()
  const allPain: { day: string; value: number }[] = []
  for (const l of inPeriod) {
    if (l.pain_after === null) continue
    const d = dayKey(l.logged_at)
    const e = byDay.get(d) ?? { sum: 0, n: 0 }
    e.sum += l.pain_after
    e.n += 1
    byDay.set(d, e)
    allPain.push({ day: d, value: l.pain_after })
  }
  for (const v of [...vas].sort((a, b) => a.at.localeCompare(b.at))) {
    const d = dayKey(v.at)
    if (!periodSet.has(d)) continue
    const e = byDay.get(d) ?? { sum: 0, n: 0 }
    e.survey = v.value
    byDay.set(d, e)
    allPain.push({ day: d, value: v.value })
  }
  const daily: PainDay[] = [...byDay.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, e]) => ({
      date,
      ...(e.n ? { session: round1(e.sum / e.n) } : {}),
      ...(e.survey !== undefined ? { survey: e.survey } : {}),
    }))
  const weeks = new Map<string, number[]>()
  for (const p of allPain) {
    const w = mondayOf(p.day)
    const arr = weeks.get(w) ?? []
    arr.push(p.value)
    weeks.set(w, arr)
  }
  const weekly: PainWeek[] = [...weeks.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([weekStart, vs]) => ({ weekStart, avg: round1(avg(vs)!), min: Math.min(...vs), max: Math.max(...vs), n: vs.length }))
  const firstWeekCut = shiftDay(from, 6)
  const lastWeekCut = shiftDay(today, -6)
  const painFirstWeek = avg(allPain.filter((p) => p.day <= firstWeekCut).map((p) => p.value))
  const painLastWeek = avg(allPain.filter((p) => p.day >= lastWeekCut).map((p) => p.value))

  // ── Kwestionariusze ─────────────────────────────────────────────────────────
  const assignments = ((assignmentsRaw.data ?? []) as AssignmentRow[])
  type RespRow = { id: string; survey_id: string; program_survey_id: string | null; answers: Record<string, unknown>; completed_at: string }
  const responses = ((responsesRaw.data ?? []) as unknown as RespRow[]).map((r) => ({ ...r, completed_at: isoUtc(r.completed_at) }))
  const surveyIds = [...new Set([...assignments.map((a) => a.survey_id), ...responses.map((r) => r.survey_id)])]
  const [names, questions] = await Promise.all([
    surveyNameMap(sb, practitionerId, surveyIds),
    surveyIds.length
      ? sb.from("survey_questions").select("id, survey_id, type, max_value").in("survey_id", surveyIds)
      : Promise.resolve({ data: [] as { id: string; survey_id: string; type: string; max_value: number | null }[] }),
  ])
  const qById = new Map(((questions.data ?? []) as { id: string; survey_id: string; type: string; max_value: number | null }[]).map((q) => [q.id, q]))
  const programById = new Map(programs.map((p) => [p.id, p]))

  const lastByAssignment = new Map<string, string>()
  for (const r of responses) {
    if (r.program_survey_id && !lastByAssignment.has(r.program_survey_id)) lastByAssignment.set(r.program_survey_id, r.completed_at)
  }
  const assignmentReports: SurveyAssignmentReport[] = assignments
    .filter((a) => names.has(a.survey_id))
    .map((a) => {
      const p = programById.get(a.program_id)
      const last = lastByAssignment.get(a.id) ?? null
      return {
        id: a.id,
        surveyName: names.get(a.survey_id)!,
        programName: p?.name ?? "—",
        schedule: scheduleLabel(a.schedule, a.custom_interval_days),
        lastResponseAt: last,
        due: p
          ? isSurveyDue({
              schedule: a.schedule,
              custom_interval_days: a.custom_interval_days,
              last_response_at: last,
              program_end_date: p.end_date ? isoUtc(p.end_date) : null,
              program_status: p.status,
            }, now)
          : false,
      }
    })

  const results: SurveyResultReport[] = responses
    .filter((r) => periodSet.has(dayKey(r.completed_at)) && names.has(r.survey_id))
    .map((r) => {
      let score = 0
      let maxScore = 0
      let scaled = 0
      for (const [qid, val] of Object.entries(r.answers ?? {})) {
        const q = qById.get(qid)
        const n = Number(val)
        if (q?.type === "scale" && Number.isFinite(n)) {
          score += n
          maxScore += q.max_value ?? 0
          scaled++
        }
      }
      return {
        id: r.id,
        surveyName: names.get(r.survey_id)!,
        completedAt: r.completed_at,
        score: scaled ? score : null,
        maxScore: scaled && maxScore ? maxScore : null,
        answered: Object.keys(r.answers ?? {}).length,
      }
    })

  const activeDays = new Set(inPeriod.map((l) => dayKey(l.logged_at)))
  const lastLogRaw = (lastLogRes.data?.[0] as { logged_at?: string } | undefined)?.logged_at
  const lastLog = lastLogRaw ? isoUtc(lastLogRaw) : null

  return {
    patient: {
      id: patient.id,
      firstName: patient.first_name,
      lastName: patient.last_name,
      birthYear: patient.birth_year,
      gender: patient.gender,
      createdAt: patient.created_at,
      lastSeenAt: patient.last_seen_at,
    },
    practitioner: practitioner ?? null,
    period: { days, from, to: today, dayCount: periodDays.length },
    summary: {
      adherencePct: engSummary.pct,
      done: engSummary.done,
      expected: engSummary.planned,
      activeDays: activeDays.size,
      lastActivityAt: lastLog,
      painRatings: allPain.length,
      avgPain: allPain.length ? round1(avg(allPain.map((p) => p.value))!) : null,
      painFirstWeek: painFirstWeek !== null ? round1(painFirstWeek) : null,
      painLastWeek: painLastWeek !== null ? round1(painLastWeek) : null,
      surveysCompleted: results.length,
    },
    programs: programReports,
    protocols,
    pain: { daily, weekly },
    surveys: { assignments: assignmentReports, results },
    generatedAt: now.toISOString(),
    durationMs: Date.now() - t0,
  }
}

// ─── Eksport danych pacjenta (CSV) ────────────────────────────────────────────

export type PatientExportKind = "logi" | "kwestionariusze"

/** CSV z dziennikiem ćwiczeń albo odpowiedziami z kwestionariuszy. null = brak dostępu. */
export async function buildPatientExportCsv(
  sb: Sb,
  practitionerId: string,
  patientId: string,
  kind: PatientExportKind,
  now: Date = new Date()
): Promise<{ filename: string; csv: string; rows: number } | null> {
  const { data: patient } = await sb
    .from("patients")
    .select("id, first_name, last_name")
    .eq("id", patientId)
    .eq("practitioner_id", practitionerId)
    .maybeSingle()
  if (!patient) return null

  const base = `${fileSlug(`${patient.last_name} ${patient.first_name}`)}-${kind}-${dayKey(now)}.csv`

  if (kind === "logi") {
    const { data: programsRaw } = await sb
      .from("patient_programs")
      .select("id, name, patient_program_items(id, side, exercises(name))")
      .eq("patient_id", patientId)
      .eq("practitioner_id", practitionerId)
    type P = { id: string; name: string; patient_program_items: { id: string; side: string | null; exercises: { name: string } | { name: string }[] | null }[] | null }
    const programs = (programsRaw ?? []) as unknown as P[]
    const programName = new Map(programs.map((p) => [p.id, p.name]))
    const itemInfo = new Map<string, { name: string; side: string | null }>()
    for (const p of programs)
      for (const i of p.patient_program_items ?? []) itemInfo.set(i.id, { name: one(i.exercises)?.name ?? "Ćwiczenie", side: i.side })

    const logs = programs.length
      ? await fetchAll<{
          program_id: string
          program_item_id: string | null
          completed_sets: number | null
          completed_reps: number | null
          pain_before: number | null
          pain_after: number | null
          notes: string | null
          logged_at: string
        }>((f, t) =>
          sb
            .from("patient_exercise_logs")
            .select("id, program_id, program_item_id, completed_sets, completed_reps, pain_before, pain_after, notes, logged_at")
            .eq("patient_id", patientId)
            .in("program_id", programs.map((p) => p.id))
            .order("logged_at", { ascending: true })
            .order("id")
            .range(f, t)
        )
      : []

    const csv = toCsv(
      ["Data i godzina", "Program", "Ćwiczenie", "Strona", "Wykonane serie", "Wykonane powtórzenia", "Ból przed (0–10)", "Ból po całej sesji (0–10)", "Notatka pacjenta"],
      logs.map((l) => {
        const info = l.program_item_id ? itemInfo.get(l.program_item_id) : undefined
        return [
          dateTimeCsv(l.logged_at),
          programName.get(l.program_id) ?? "",
          info?.name ?? "(ćwiczenie usunięte z programu)",
          info?.side ? SIDE_LABELS[info.side] ?? info.side : "",
          l.completed_sets,
          l.completed_reps,
          l.pain_before,
          l.pain_after,
          l.notes,
        ]
      })
    )
    return { filename: base, csv, rows: logs.length }
  }

  // Kwestionariusze: jeden wiersz na odpowiedź
  const responses = await fetchAll<{ id: string; survey_id: string; answers: Record<string, unknown>; completed_at: string }>((f, t) =>
    sb
      .from("patient_survey_responses")
      .select("id, survey_id, answers, completed_at, patients!inner(practitioner_id)")
      .eq("patient_id", patientId)
      .eq("patients.practitioner_id", practitionerId)
      .order("completed_at", { ascending: true })
      .order("id")
      .range(f, t)
  )
  const surveyIds = [...new Set(responses.map((r) => r.survey_id))]
  const names = await surveyNameMap(sb, practitionerId, surveyIds)
  const { data: qs } = surveyIds.length
    ? await sb.from("survey_questions").select("id, survey_id, order, question").in("survey_id", surveyIds)
    : { data: [] }
  const qById = new Map(((qs ?? []) as { id: string; order: number; question: string }[]).map((q) => [q.id, q]))

  const rows: (string | number | null)[][] = []
  for (const r of responses) {
    const entries = Object.entries(r.answers ?? {}).sort(
      ([a], [b]) => (qById.get(a)?.order ?? 999) - (qById.get(b)?.order ?? 999)
    )
    for (const [qid, val] of entries) {
      const q = qById.get(qid)
      const answer = typeof val === "number" ? val : typeof val === "boolean" ? (val ? "Tak" : "Nie") : String(val ?? "")
      rows.push([dateTimeCsv(r.completed_at), names.get(r.survey_id) ?? "Kwestionariusz", q ? q.order : null, q?.question ?? "", answer])
    }
  }
  const csv = toCsv(["Data wypełnienia", "Kwestionariusz", "Nr pytania", "Pytanie", "Odpowiedź"], rows)
  return { filename: base, csv, rows: rows.length }
}
