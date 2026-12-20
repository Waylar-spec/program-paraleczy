/**
 * Alerty pulpitu „Dziś” — kto z pacjentów potrzebuje dziś uwagi fizjoterapeuty.
 *
 * Moduł jest czysty (bez zapytań do bazy): dostaje surowe wiersze, zwraca migawki
 * pacjentów i listę alertów. Dane ładuje `lib/analytics/dashboard.ts`.
 * Wszystkie progi są w jednym obiekcie `ALERT_CONFIG`.
 *
 * Reguły (jeden pacjent może mieć kilka alertów różnych typów):
 *
 * | typ               | waga    | kiedy                                                                 |
 * |-------------------|---------|-----------------------------------------------------------------------|
 * | pain_spike        | wysoka  | ostatni ból (≤ 7 dni) ≥ 7/10 albo o ≥ 3 pkt wyżej niż zwykle           |
 * | unread_messages   | wys./śr.| nieprzeczytane wiadomości od pacjenta (wysoka, gdy ostatnia ≤ 72 h)    |
 * | never_logged_in   | średnia | trwający program od ≥ 3 dni, a pacjent nie otworzył aplikacji         |
 * | never_exercised   | średnia | otwiera aplikację, ale od startu programu (≥ 3 dni) zero ćwiczeń      |
 * | inactive          | średnia | trwający program i brak ćwiczeń od ≥ 7 dni                            |
 * | survey_overdue    | średnia | kwestionariusz należny od ≥ 3 dni (wg `isSurveyDue`)                   |
 * | low_adherence     | niska   | ćwiczy, ale wykonanie planu z 7 dni < 50%                             |
 * | program_ending    | niska   | program kończy się w ciągu 7 dni i nie ma kolejnego                   |
 * | program_ended     | niska   | ostatni program skończył się ≤ 14 dni temu i nie ma nowego            |
 *
 * Z czterech alertów o zaangażowaniu (never_logged_in > never_exercised > inactive > low_adherence)
 * pacjent dostaje najwyżej jeden — najbardziej konkretny.
 *
 * Daty: dni liczone są w strefie Europe/Warsaw. Kolumny `timestamp without time zone`
 * z Supabase przychodzą bez strefy (np. „2026-12-18T21:01:07.67”) — to czas UTC, patrz `parseDbTs`.
 * `start_date` / `end_date` programu to daty kalendarzowe — bierzemy z nich tylko „RRRR-MM-DD”.
 */

import { patientEngagement, type EngagementLog, type EngagementProgram } from "./engagement"
import { isSurveyDue, type SurveySchedule } from "@/lib/survey-due"

// ─── Konfiguracja ───────────────────────────────────────────────────────────────

export const ALERT_CONFIG = {
  /** Strefa, w której liczymy „dziś”, dni ćwiczeń i tydzień. */
  timeZone: "Europe/Warsaw",
  /** Ile dni wstecz czytamy logi ćwiczeń (bazowy ból, aktywność, feed). */
  logWindowDays: 28,

  /** Brak ćwiczeń przez tyle dni przy trwającym programie → `inactive`. */
  inactiveDays: 7,
  /** Okno liczenia wykonania planu (adherence). */
  adherenceWindowDays: 7,
  /**
   * Zakładana liczba sesji w tygodniu. W bazie nie ma częstotliwości programu,
   * więc „100%” = każda pozycja programu wykonana tyle razy w tygodniu.
   */
  expectedSessionsPerWeek: 3,
  /** Wykonanie poniżej tego progu (w %) → `low_adherence`. */
  lowAdherencePct: 50,
  /** Program musi „oczekiwać” co najmniej tylu sesji w oknie, żeby liczyć wykonanie. */
  minExpectedSessions: 1,

  /** Ból ≥ tej wartości (0–10) → `pain_spike`. */
  painHigh: 7,
  /** Wzrost bólu o tyle punktów względem bazowego → `pain_spike`. */
  painRiseVsBaseline: 3,
  /** Ostatni pomiar bólu musi być nie starszy niż tyle dni. */
  painRecentDays: 7,
  /** Minimalna liczba wcześniejszych dni z bólem, żeby wyznaczyć poziom bazowy (mediana). */
  painBaselineMinDays: 2,

  /** Kwestionariusz należny od tylu dni → `survey_overdue`. */
  surveyOverdueGraceDays: 3,

  /** Program kończy się w ciągu tylu dni → `program_ending` (i lista „Kończące się programy”). */
  endingSoonDays: 7,
  /** Program skończył się najwyżej tyle dni temu → `program_ended`. */
  endedLookbackDays: 14,

  /** Ile dni od startu programu dajemy na pierwsze logowanie / pierwsze ćwiczenie. */
  newPatientGraceDays: 3,

  /** Nieprzeczytana wiadomość młodsza niż tyle godzin → waga wysoka. */
  unreadFreshHours: 72,

  /** Nieprzeczytane starsze niż tyle dni → waga niska (stare wątki nie zaśmiecają pulpitu). */
  unreadStaleDays: 30,
} as const

export type AlertConfig = typeof ALERT_CONFIG

// ─── Typy ────────────────────────────────────────────────────────────────────────

export type AlertSeverity = "high" | "medium" | "low"

export type AlertType =
  | "pain_spike"
  | "unread_messages"
  | "never_logged_in"
  | "never_exercised"
  | "inactive"
  | "survey_overdue"
  | "low_adherence"
  | "program_ending"
  | "program_ended"
  | "patient_feedback"
  | "phase_ready"

export type PatientAlert = {
  /** Stabilny klucz: `${type}:${patientId}` (+ id ankiety dla survey_overdue). */
  id: string
  type: AlertType
  severity: AlertSeverity
  patientId: string
  patientName: string
  /** Krótki powód po polsku, np. „Brak ćwiczeń od 12 dni”. */
  reason: string
  /** Doprecyzowanie (opcjonalne), np. „ostatnio 7 gru · program „Kolano — faza 2””. */
  detail?: string
  /** Link do profilu pacjenta. */
  href: string
  /** Link do czatu z pacjentem. */
  chatHref: string
  /** Moment zdarzenia (ISO) — do sortowania w obrębie wagi. */
  at?: string
}

export const SEVERITY_LABEL: Record<AlertSeverity, string> = {
  high: "Pilne",
  medium: "Do sprawdzenia",
  low: "Dla informacji",
}

export const ALERT_TYPE_LABEL: Record<AlertType, string> = {
  pain_spike: "Ból",
  unread_messages: "Wiadomości",
  never_logged_in: "Brak logowania",
  never_exercised: "Brak ćwiczeń",
  inactive: "Nieaktywny",
  survey_overdue: "Kwestionariusz",
  low_adherence: "Niskie wykonanie",
  program_ending: "Koniec programu",
  program_ended: "Program zakończony",
  patient_feedback: "Opinia pacjenta",
  phase_ready: "Gotowy do kolejnej fazy",
}

/** Surowe wiersze z bazy (kształt jak z Supabase). */
export type PatientRow = {
  id: string
  first_name: string
  last_name: string
  last_seen_at: string | null
  created_at: string
}

export type ProgramSurveyRow = {
  id: string
  survey_id: string
  schedule: SurveySchedule
  custom_interval_days: number | null
}

export type ProgramRow = {
  id: string
  patient_id: string
  name: string
  status: string
  start_date: string
  end_date: string | null
  created_at: string
  /** Ostatnia zmiana — dla zamkniętych programów = dzień zamknięcia. */
  updated_at?: string | null
  /** 1–7 albo null = codziennie. */
  sessions_per_week?: number | null
  /** Liczba pozycji (ćwiczeń) w programie. */
  item_count: number
  surveys: ProgramSurveyRow[]
}

export type LogRow = {
  patient_id: string
  program_id: string
  program_item_id: string | null
  logged_at: string
  pain_after: number | null
}

export type UnreadMessageRow = { patient_id: string; created_at: string }

export type SurveyResponseRow = {
  patient_id: string
  survey_id: string
  program_survey_id: string | null
  completed_at: string
  answers: unknown
}

export type AlertInput = {
  patients: PatientRow[]
  programs: ProgramRow[]
  logs: LogRow[]
  unread: UnreadMessageRow[]
  responses: SurveyResponseRow[]
  /** survey_id → id pierwszego pytania ankiety VAS (ocena bólu 0–10). */
  vasFirstQuestion: Map<string, string>
  /** survey_id → nazwa (do treści alertu). */
  surveyNames: Map<string, string>
}

// ─── Daty ────────────────────────────────────────────────────────────────────────

const DAY_MS = 24 * 60 * 60 * 1000

/** Timestamp z Supabase → Date. Kolumny bez strefy są w UTC, a `new Date()` wziąłby czas lokalny. */
export function parseDbTs(ts: string): Date {
  return new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(ts) ? ts : `${ts}Z`)
}

const dayFormatters = new Map<string, Intl.DateTimeFormat>()

/** Dzień kalendarzowy „RRRR-MM-DD” w podanej strefie. */
export function dayKey(d: Date, timeZone: string = ALERT_CONFIG.timeZone): string {
  let f = dayFormatters.get(timeZone)
  if (!f) {
    f = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" })
    dayFormatters.set(timeZone, f)
  }
  return f.format(d)
}

/** Data kalendarzowa z kolumny programu (start_date / end_date) — bez przeliczania stref. */
export function calendarDay(ts: string): string {
  return ts.slice(0, 10)
}

/** Różnica w dniach a − b dla kluczy „RRRR-MM-DD”. */
export function diffDays(a: string, b: string): number {
  return Math.round((Date.parse(`${a}T00:00:00Z`) - Date.parse(`${b}T00:00:00Z`)) / DAY_MS)
}

/** Klucz dnia przesunięty o n dni. */
export function addDays(day: string, n: number): string {
  return new Date(Date.parse(`${day}T00:00:00Z`) + n * DAY_MS).toISOString().slice(0, 10)
}

/** Poniedziałek tygodnia, w którym leży `day`. */
export function weekStart(day: string): string {
  const dow = new Date(`${day}T00:00:00Z`).getUTCDay() // 0 = niedziela
  return addDays(day, -((dow + 6) % 7))
}

/** „18 gru” dla klucza dnia. */
export function shortDate(day: string): string {
  return new Date(`${day}T12:00:00Z`).toLocaleDateString("pl-PL", { day: "numeric", month: "short", timeZone: "UTC" })
}

/** Polska odmiana: 1 dzień, 2 dni, 5 dni / 1 wiadomość, 3 wiadomości, 5 wiadomości. */
export function plural(n: number, one: string, few: string, many: string): string {
  const abs = Math.abs(n)
  if (abs === 1) return one
  const d = abs % 10
  const dd = abs % 100
  if (d >= 2 && d <= 4 && !(dd >= 12 && dd <= 14)) return few
  return many
}

const days = (n: number) => `${n} ${plural(n, "dzień", "dni", "dni")}`

function relativeDay(n: number): string {
  if (n === 0) return "dziś"
  if (n === 1) return "wczoraj"
  return `${days(n)} temu`
}

function hoursAgo(from: Date, now: Date): string {
  const h = Math.floor((now.getTime() - from.getTime()) / 3_600_000)
  if (h < 1) return "przed chwilą"
  if (h < 24) return `${h} godz. temu`
  return relativeDay(Math.floor(h / 24))
}

function median(values: number[]): number {
  const s = [...values].sort((a, b) => a - b)
  const m = Math.floor(s.length / 2)
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}

// ─── Migawka pacjenta ────────────────────────────────────────────────────────────

export type ProgramState = ProgramRow & {
  startDay: string
  endDay: string | null
  /** Trwa dziś (status active, start ≤ dziś ≤ koniec). */
  running: boolean
  /** Przypisany, ale startuje w przyszłości. */
  upcoming: boolean
}

export type AdherenceSnapshot = {
  /** Wykonane pozycje-dni w oknie. */
  done: number
  /** Oczekiwane pozycje-dni w oknie (pozycje × oczekiwane sesje). */
  expected: number
  /** 0–100, null gdy brak trwającego programu albo jest zbyt świeży. */
  pct: number | null
  /** Dni z co najmniej jednym ćwiczeniem w oknie. */
  activeDays: number
}

export type PainPoint = { day: string; value: number; source: "session" | "vas" }

export type PatientSnapshot = {
  patient: PatientRow
  name: string
  programs: ProgramState[]
  running: ProgramState[]
  upcoming: ProgramState[]
  /** Dni (klucze) z ćwiczeniami w oknie logów. */
  logDays: Set<string>
  /** Ostatni log w oknie logów (null = brak w oknie). */
  lastLogAt: Date | null
  adherence: AdherenceSnapshot
  /** Ból dzienny (maks. z sesji / wynik VAS), rosnąco po dniu. */
  pain: PainPoint[]
  unreadCount: number
  unreadNewest: Date | null
}

export type AlertContext = {
  now: Date
  today: string
  config: AlertConfig
}

export function makeContext(now: Date = new Date(), config: AlertConfig = ALERT_CONFIG): AlertContext {
  return { now, today: dayKey(now, config.timeZone), config }
}

/** Buduje migawki wszystkich pacjentów z `input.patients` (pacjenci spoza listy, np. zarchiwizowani, są pomijani). */
export function buildSnapshots(input: AlertInput, ctx: AlertContext): Map<string, PatientSnapshot> {
  const { today, config } = ctx
  const tz = config.timeZone
  const snaps = new Map<string, PatientSnapshot>()

  for (const p of input.patients) {
    snaps.set(p.id, {
      patient: p,
      name: `${p.first_name} ${p.last_name}`.trim(),
      programs: [],
      running: [],
      upcoming: [],
      logDays: new Set(),
      lastLogAt: null,
      adherence: { done: 0, expected: 0, pct: null, activeDays: 0 },
      pain: [],
      unreadCount: 0,
      unreadNewest: null,
    })
  }

  for (const pr of input.programs) {
    const s = snaps.get(pr.patient_id)
    if (!s) continue
    const startDay = calendarDay(pr.start_date)
    const endDay = pr.end_date ? calendarDay(pr.end_date) : null
    const active = pr.status === "active"
    const state: ProgramState = {
      ...pr,
      startDay,
      endDay,
      running: active && startDay <= today && (endDay === null || endDay >= today),
      upcoming: active && startDay > today,
    }
    s.programs.push(state)
    if (state.running) s.running.push(state)
    if (state.upcoming) s.upcoming.push(state)
  }

  // Logi: dni aktywności, ostatni log, pozycje wykonane per (program, dzień), ból per dzień.
  const itemsByProgramDay = new Map<string, Set<string>>() // `${programId}|${day}` → pozycje
  const sessionPain = new Map<string, Map<string, number>>() // patient → day → max ból
  for (const l of input.logs) {
    const s = snaps.get(l.patient_id)
    if (!s) continue
    const at = parseDbTs(l.logged_at)
    const day = dayKey(at, tz)
    s.logDays.add(day)
    if (!s.lastLogAt || at > s.lastLogAt) s.lastLogAt = at
    const k = `${l.program_id}|${day}`
    let set = itemsByProgramDay.get(k)
    if (!set) itemsByProgramDay.set(k, (set = new Set()))
    set.add(l.program_item_id ?? `log:${l.logged_at}`)
    if (l.pain_after !== null && l.pain_after !== undefined) {
      let m = sessionPain.get(l.patient_id)
      if (!m) sessionPain.set(l.patient_id, (m = new Map()))
      m.set(day, Math.max(m.get(day) ?? 0, l.pain_after))
    }
  }

  // Ból z kwestionariusza VAS (pierwsze pytanie = 0–10).
  const vasPain = new Map<string, Map<string, number>>()
  for (const r of input.responses) {
    const qid = input.vasFirstQuestion.get(r.survey_id)
    if (!qid || !r.answers || typeof r.answers !== "object") continue
    const v = Number((r.answers as Record<string, unknown>)[qid])
    if (!Number.isFinite(v)) continue
    const day = dayKey(parseDbTs(r.completed_at), tz)
    let m = vasPain.get(r.patient_id)
    if (!m) vasPain.set(r.patient_id, (m = new Map()))
    m.set(day, Math.max(m.get(day) ?? 0, v))
  }

  for (const m of input.unread) {
    const s = snaps.get(m.patient_id)
    if (!s) continue
    const at = parseDbTs(m.created_at)
    s.unreadCount += 1
    if (!s.unreadNewest || at > s.unreadNewest) s.unreadNewest = at
  }

  const windowFirstDay = addDays(today, -(config.adherenceWindowDays - 1))
  for (const s of snaps.values()) {
    // Ból: dzień → maks. z sesji i VAS.
    const byDay = new Map<string, PainPoint>()
    for (const [day, value] of sessionPain.get(s.patient.id) ?? []) byDay.set(day, { day, value, source: "session" })
    for (const [day, value] of vasPain.get(s.patient.id) ?? []) {
      const prev = byDay.get(day)
      if (!prev || value >= prev.value) byDay.set(day, { day, value, source: "vas" })
    }
    s.pain = [...byDay.values()].sort((a, b) => a.day.localeCompare(b.day))

    // Zaangażowanie pacjenta z ostatnich N dni — wspólna definicja (engagement.ts):
    // dni treningowe, wszystkie programy razem (także zamknięte w trakcie okna).
    const engPrograms: EngagementProgram[] = s.programs
      .filter((pr) => pr.status !== "paused" && pr.item_count > 0)
      .map((pr) => {
        let endDay = pr.endDay
        if (pr.status === "completed" && pr.updated_at) {
          const closed = dayKey(parseDbTs(pr.updated_at), tz)
          endDay = endDay && endDay < closed ? endDay : closed
        }
        return { id: pr.id, startDay: pr.startDay, endDay, itemCount: pr.item_count, sessionsPerWeek: pr.sessions_per_week ?? null }
      })
    const engLogs: EngagementLog[] = []
    for (const pr of engPrograms) {
      for (let d = windowFirstDay; d <= today; d = addDays(d, 1)) {
        for (const item of itemsByProgramDay.get(`${pr.id}|${d}`) ?? []) engLogs.push({ programId: pr.id, itemId: item, day: d })
      }
    }
    const e = patientEngagement(engPrograms, engLogs, windowFirstDay, today, today)
    s.adherence = {
      done: e.done,
      expected: e.planned,
      // Za mało planu w oknie (program dopiero ruszył) — jeszcze nie oceniamy.
      pct: e.planned >= config.minExpectedSessions ? e.pct : null,
      activeDays: [...s.logDays].filter((d) => d >= windowFirstDay).length,
    }
  }

  return snaps
}

// ─── Reguły ──────────────────────────────────────────────────────────────────────

type Draft = Omit<PatientAlert, "id" | "patientId" | "patientName" | "href" | "chatHref"> & { key?: string }

function painRule(s: PatientSnapshot, ctx: AlertContext): Draft | null {
  const { config, today } = ctx
  if (!s.pain.length) return null
  const last = s.pain[s.pain.length - 1]
  const age = diffDays(today, last.day)
  if (age > config.painRecentDays) return null

  const earlier = s.pain.slice(0, -1).map((p) => p.value)
  const baseline = earlier.length >= config.painBaselineMinDays ? median(earlier) : null
  const source = last.source === "vas" ? "w kwestionariuszu VAS" : "po ćwiczeniach"
  const when = `${relativeDay(age)} (${shortDate(last.day)})`

  if (last.value >= config.painHigh) {
    return {
      type: "pain_spike",
      severity: "high",
      reason: `Ból ${last.value}/10 ${source}`,
      detail: baseline !== null ? `${when} · zwykle ok. ${Math.round(baseline)}/10` : when,
      at: `${last.day}T12:00:00Z`,
    }
  }
  if (baseline !== null && last.value - baseline >= config.painRiseVsBaseline) {
    return {
      type: "pain_spike",
      severity: "high",
      reason: `Ból wzrósł do ${last.value}/10 ${source}`,
      detail: `${when} · zwykle ok. ${Math.round(baseline)}/10`,
      at: `${last.day}T12:00:00Z`,
    }
  }
  return null
}

function unreadRule(s: PatientSnapshot, ctx: AlertContext): Draft | null {
  if (!s.unreadCount || !s.unreadNewest) return null
  const age = ctx.now.getTime() - s.unreadNewest.getTime()
  const fresh = age <= ctx.config.unreadFreshHours * 3_600_000
  const stale = age > ctx.config.unreadStaleDays * 86_400_000
  const n = s.unreadCount
  return {
    type: "unread_messages",
    severity: fresh ? "high" : stale ? "low" : "medium",
    reason: `${n} ${plural(n, "nieprzeczytana wiadomość", "nieprzeczytane wiadomości", "nieprzeczytanych wiadomości")}`,
    detail: `ostatnia ${hoursAgo(s.unreadNewest, ctx.now)}`,
    at: s.unreadNewest.toISOString(),
  }
}

/** Jeden alert o zaangażowaniu: never_logged_in > never_exercised > inactive > low_adherence. */
function engagementRule(s: PatientSnapshot, ctx: AlertContext): Draft | null {
  const { config, today } = ctx
  if (!s.running.length) return null

  const latestStart = s.running.reduce((m, p) => (p.startDay > m ? p.startDay : m), s.running[0].startDay)
  const earliestStart = s.running.reduce((m, p) => (p.startDay < m ? p.startDay : m), s.running[0].startDay)
  const sinceLatestStart = diffDays(today, latestStart)
  const programLabel = s.running.length === 1 ? `program „${s.running[0].name}”` : `${s.running.length} programy`

  // Nigdy nie otworzył aplikacji.
  if (!s.patient.last_seen_at && sinceLatestStart >= config.newPatientGraceDays) {
    return {
      type: "never_logged_in",
      severity: "medium",
      reason: "Nie otworzył jeszcze aplikacji",
      detail: `${programLabel} od ${shortDate(earliestStart)} (${days(diffDays(today, earliestStart))})`,
      at: `${earliestStart}T00:00:00Z`,
    }
  }

  const windowStart = addDays(today, -(config.logWindowDays - 1))
  const lastLogDay = s.lastLogAt ? dayKey(s.lastLogAt, config.timeZone) : null
  const loggedSinceStart = lastLogDay !== null && lastLogDay >= earliestStart

  // Otwiera aplikację, ale od startu programu nic nie zrobił (start w oknie logów, więc wiemy na pewno).
  if (!loggedSinceStart && earliestStart >= windowStart && sinceLatestStart >= config.newPatientGraceDays) {
    const n = diffDays(today, earliestStart)
    return {
      type: "never_exercised",
      severity: "medium",
      reason: `Żadnego ćwiczenia od startu programu (${days(n)})`,
      detail: `${programLabel} od ${shortDate(earliestStart)}`,
      at: `${earliestStart}T00:00:00Z`,
    }
  }

  // Brak ćwiczeń od N dni — liczone od ostatniego logu albo od startu najnowszego programu.
  const anchor = lastLogDay && lastLogDay > latestStart ? lastLogDay : latestStart
  const idle = diffDays(today, anchor)
  if (idle >= config.inactiveDays) {
    const unknownPast = !lastLogDay && anchor < windowStart
    return {
      type: "inactive",
      severity: "medium",
      reason: unknownPast
        ? `Brak ćwiczeń od ponad ${config.logWindowDays} dni`
        : `Brak ćwiczeń od ${days(idle)}`,
      detail: lastLogDay && lastLogDay === anchor
        ? `ostatnio ${shortDate(lastLogDay)} · ${programLabel}`
        : `${programLabel} od ${shortDate(latestStart)}`,
      at: `${anchor}T00:00:00Z`,
    }
  }

  // Ćwiczy, ale za mało.
  const a = s.adherence
  if (a.pct !== null && a.pct < config.lowAdherencePct) {
    return {
      type: "low_adherence",
      severity: "low",
      reason: `Zaangażowanie ${a.pct}% w ${config.adherenceWindowDays} dni`,
      detail: `${a.activeDays} ${plural(a.activeDays, "dzień", "dni", "dni")} z ćwiczeniami · ${String(a.done).replace(".", ",")} z ${String(a.expected).replace(".", ",")} dni treningowych w planie`,
      at: s.lastLogAt?.toISOString(),
    }
  }
  return null
}

/** Od którego dnia kwestionariusz jest należny (null = nie jest). Spójne z `isSurveyDue`. */
function surveyDueSince(
  schedule: SurveySchedule,
  intervalDays: number | null,
  lastDay: string | null,
  program: ProgramState
): string | null {
  switch (schedule) {
    case "on_start":
      return lastDay ? null : program.startDay
    case "weekly":
      return lastDay ? addDays(lastDay, 7) : program.startDay
    case "custom":
      if (!intervalDays || intervalDays <= 0) return lastDay ? null : program.startDay
      return lastDay ? addDays(lastDay, intervalDays) : program.startDay
    case "on_end": {
      if (!program.endDay) return null
      const from = addDays(program.endDay, -7)
      return lastDay && lastDay >= from ? null : from
    }
    default:
      return null
  }
}

function surveyRules(s: PatientSnapshot, input: AlertInput, ctx: AlertContext): Draft[] {
  const { config, today, now } = ctx
  const out: Draft[] = []
  for (const pr of s.running) {
    for (const ps of pr.surveys) {
      const last = input.responses
        .filter((r) => r.program_survey_id === ps.id || (r.patient_id === s.patient.id && r.survey_id === ps.survey_id))
        .reduce<string | null>((m, r) => (!m || r.completed_at > m ? r.completed_at : m), null)
      const due = isSurveyDue(
        {
          schedule: ps.schedule,
          custom_interval_days: ps.custom_interval_days,
          last_response_at: last ? parseDbTs(last).toISOString() : null,
          program_end_date: pr.end_date ? `${pr.endDay}T00:00:00Z` : null,
          program_status: pr.status,
        },
        now
      )
      if (!due) continue
      const lastDay = last ? dayKey(parseDbTs(last), config.timeZone) : null
      const since = surveyDueSince(ps.schedule, ps.custom_interval_days, lastDay, pr)
      if (!since) continue
      const overdue = diffDays(today, since)
      if (overdue < config.surveyOverdueGraceDays) continue
      const name = input.surveyNames.get(ps.survey_id) ?? "Kwestionariusz"
      out.push({
        key: ps.id,
        type: "survey_overdue",
        severity: "medium",
        reason: `Niewypełniony kwestionariusz „${name}”`,
        detail: `czeka od ${days(overdue)}${lastDay ? ` · ostatnio ${shortDate(lastDay)}` : ""}`,
        at: `${since}T00:00:00Z`,
      })
    }
  }
  return out
}

function programRules(s: PatientSnapshot, ctx: AlertContext): Draft | null {
  const { config, today } = ctx

  // Kończy się wkrótce — tylko jeśli nie ma nic, co trwa dłużej albo startuje później.
  if (s.running.length) {
    const lastEnd = s.running.reduce<string | null>((m, p) => (p.endDay === null ? "9999-12-31" : !m || p.endDay > m ? p.endDay : m), null)
    if (s.upcoming.length || !lastEnd) return null
    const left = diffDays(lastEnd, today)
    if (left > config.endingSoonDays) return null
    const ending = s.running.find((p) => p.endDay === lastEnd)!
    return {
      type: "program_ending",
      severity: "low",
      reason: left === 0 ? "Program kończy się dziś" : `Program kończy się za ${days(left)}`,
      detail: `„${ending.name}” · ${shortDate(lastEnd)} · brak kolejnego`,
      at: `${lastEnd}T00:00:00Z`,
    }
  }

  // Zakończony niedawno, bez nowego.
  if (s.upcoming.length) return null
  const ended = s.programs
    .filter((p) => p.endDay !== null && p.endDay < today)
    .sort((a, b) => (b.endDay ?? "").localeCompare(a.endDay ?? ""))[0]
  if (!ended?.endDay) return null
  const ago = diffDays(today, ended.endDay)
  if (ago > config.endedLookbackDays) return null
  return {
    type: "program_ended",
    severity: "low",
    reason: `Program zakończył się ${relativeDay(ago)}`,
    detail: `„${ended.name}” · brak nowego programu`,
    at: `${ended.endDay}T00:00:00Z`,
  }
}

const SEVERITY_ORDER: Record<AlertSeverity, number> = { high: 0, medium: 1, low: 2 }
const TYPE_ORDER: Record<AlertType, number> = {
  pain_spike: 0,
  unread_messages: 1,
  never_logged_in: 2,
  never_exercised: 3,
  inactive: 4,
  survey_overdue: 5,
  low_adherence: 6,
  program_ending: 7,
  program_ended: 8,
  patient_feedback: 9,
  phase_ready: 10,
}

/** Wszystkie alerty, posortowane: waga → typ → najnowsze zdarzenie. */
export function computeAlerts(
  snapshots: Map<string, PatientSnapshot>,
  input: AlertInput,
  ctx: AlertContext
): PatientAlert[] {
  const alerts: PatientAlert[] = []
  for (const s of snapshots.values()) {
    const drafts = [
      painRule(s, ctx),
      unreadRule(s, ctx),
      engagementRule(s, ctx),
      ...surveyRules(s, input, ctx),
      programRules(s, ctx),
    ].filter((d): d is Draft => d !== null)
    for (const { key, ...d } of drafts) {
      alerts.push({
        ...d,
        id: `${d.type}:${s.patient.id}${key ? `:${key}` : ""}`,
        patientId: s.patient.id,
        patientName: s.name,
        href: `/pacjenci/${s.patient.id}`,
        chatHref: `/komunikacja/${s.patient.id}`,
      })
    }
  }
  return alerts.sort(
    (a, b) =>
      SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity] ||
      TYPE_ORDER[a.type] - TYPE_ORDER[b.type] ||
      (b.at ?? "").localeCompare(a.at ?? "")
  )
}

/** Pacjenci z co najmniej jednym alertem o wadze wysokiej lub średniej. */
export function patientsNeedingAttention(alerts: PatientAlert[]): number {
  return new Set(alerts.filter((a) => a.severity !== "low").map((a) => a.patientId)).size
}
