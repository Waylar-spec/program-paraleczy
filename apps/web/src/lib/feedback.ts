/**
 * Informacja zwrotna pacjenta po sesji — wspólne typy, etykiety i reguły alertów.
 * Bez "use server": plik importują i komponenty klienta, i akcje serwerowe.
 *
 * Skala trudności: 5 stopni słownych, a nie RPE 0–10. Pacjent chwilę wcześniej ocenia ból
 * na skali 0–10 (VAS); druga siatka 0–10 obok myli obie skale i wydłuża wypełnianie.
 * Pięć podpisanych przycisków to jedno dotknięcie, a środek skali (3 „W sam raz”) to cel
 * dawkowania — fizjoterapeuta od razu widzi odchylenie w obie strony.
 */

export const DIFFICULTY_LEVELS = [
  { value: 1, label: "Za łatwo", short: "Za łatwo" },
  { value: 2, label: "Łatwo", short: "Łatwo" },
  { value: 3, label: "W sam raz", short: "OK" },
  { value: 4, label: "Ciężko", short: "Ciężko" },
  { value: 5, label: "Za ciężko", short: "Za ciężko" },
] as const

export type Difficulty = (typeof DIFFICULTY_LEVELS)[number]["value"]

export const FEELINGS = [
  { value: "worse", label: "Gorzej" },
  { value: "same", label: "Bez zmian" },
  { value: "better", label: "Lepiej" },
] as const

export type Feeling = (typeof FEELINGS)[number]["value"]

export const EXERCISE_FLAGS = [
  { value: "painful", label: "Bolesne" },
  { value: "too_hard", label: "Za trudne" },
  { value: "too_easy", label: "Za łatwe" },
  { value: "unclear", label: "Nie rozumiem" },
] as const

export type ExerciseFlag = (typeof EXERCISE_FLAGS)[number]["value"]

export const FLAG_VALUES = EXERCISE_FLAGS.map((f) => f.value) as [ExerciseFlag, ...ExerciseFlag[]]
export const FEELING_VALUES = FEELINGS.map((f) => f.value) as [Feeling, ...Feeling[]]

export const COMMENT_MAX = 1000
export const FLAG_NOTE_MAX = 500

export function difficultyLabel(v: number) {
  return DIFFICULTY_LEVELS.find((d) => d.value === v)?.label ?? String(v)
}
export function feelingLabel(v: string | null) {
  return FEELINGS.find((f) => f.value === v)?.label ?? null
}
export function flagLabel(v: string) {
  return EXERCISE_FLAGS.find((f) => f.value === v)?.label ?? v
}

/** Dzisiejsza data w Polsce (YYYY-MM-DD) — sesja wieczorem nie przeskakuje na „jutro” jak w UTC. */
export function warsawDate(d: Date = new Date()) {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Warsaw" }).format(d)
}

export type ActionResult<T = undefined> = { ok: true; data: T } | { ok: false; error: string }

// ─── Alerty ───────────────────────────────────────────────────────────────────

export type FeedbackAlertType =
  | "painful_exercise" // to samo ćwiczenie oznaczone „Bolesne” ≥ 2 razy (różne dni)
  | "too_hard_sessions" // ≥ 2 sesje „Za ciężko” (5)
  | "feeling_worse" // ≥ 2 sesje z samopoczuciem „Gorzej”
  | "unclear_exercise" // pacjent nie rozumie ćwiczenia
  | "patient_comment" // nowy komentarz do fizjoterapeuty

export type FeedbackAlertSeverity = "high" | "medium" | "low"

export interface FeedbackAlert {
  type: FeedbackAlertType
  severity: FeedbackAlertSeverity
  patientId: string
  patientName: string
  exerciseId: string | null
  exerciseName: string | null
  /** Liczba zdarzeń w oknie czasowym (dni z flagą / sesje / komentarze). */
  count: number
  /** Data ostatniego zdarzenia, YYYY-MM-DD. */
  lastDate: string
  message: string
}

export interface FeedbackAlertOptions {
  /** Okno czasowe w dniach (domyślnie 7). */
  days?: number
  /** Ile dni z flagą „Bolesne” dla jednego ćwiczenia uruchamia alert (domyślnie 2). */
  painfulThreshold?: number
  /** Ile sesji „Za ciężko” / „Gorzej” uruchamia alert (domyślnie 2). */
  sessionThreshold?: number
  /** Ograniczenie do jednego pacjenta. */
  patientId?: string
}

export interface AlertSessionRow {
  patient_id: string
  session_date: string
  difficulty: number
  feeling: string | null
  comment: string | null
}

export interface AlertFlagRow {
  patient_id: string
  exercise_id: string | null
  program_item_id: string | null
  flag: string
  session_date: string
}

/** 2 sesje, 5 sesji, 22 sesje… */
function plSessions(n: number) {
  const m10 = n % 10
  const m100 = n % 100
  return m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? "sesje" : "sesji"
}

const SEVERITY_ORDER: Record<FeedbackAlertSeverity, number> = { high: 0, medium: 1, low: 2 }

/** Czysta funkcja reguł — dane wejściowe muszą być już zawężone do okna czasowego. */
export function computeFeedbackAlerts(
  sessions: AlertSessionRow[],
  flags: AlertFlagRow[],
  names: { patients: Map<string, string>; exercises: Map<string, string> },
  opts: Required<Pick<FeedbackAlertOptions, "painfulThreshold" | "sessionThreshold">>
): FeedbackAlert[] {
  const alerts: FeedbackAlert[] = []
  const pName = (id: string) => names.patients.get(id) ?? "Pacjent"
  const exName = (id: string | null) => (id ? names.exercises.get(id) ?? null : null)
  const maxDate = (dates: string[]) => dates.reduce((a, b) => (b > a ? b : a), "")

  // Flagi ćwiczeń: grupujemy po pacjencie + ćwiczeniu (albo pozycji programu, gdy brak ćwiczenia).
  const flagGroups = new Map<string, { patientId: string; exerciseId: string | null; flag: string; dates: Set<string> }>()
  for (const f of flags) {
    const key = `${f.patient_id}|${f.exercise_id ?? f.program_item_id ?? "?"}|${f.flag}`
    const g = flagGroups.get(key) ?? { patientId: f.patient_id, exerciseId: f.exercise_id, flag: f.flag, dates: new Set() }
    g.dates.add(f.session_date)
    flagGroups.set(key, g)
  }
  for (const g of flagGroups.values()) {
    const dates = [...g.dates]
    const name = exName(g.exerciseId)
    if (g.flag === "painful" && dates.length >= opts.painfulThreshold) {
      alerts.push({
        type: "painful_exercise",
        severity: "high",
        patientId: g.patientId,
        patientName: pName(g.patientId),
        exerciseId: g.exerciseId,
        exerciseName: name,
        count: dates.length,
        lastDate: maxDate(dates),
        message: `„${name ?? "Ćwiczenie"}” oznaczone jako bolesne ${dates.length}× w ostatnich dniach`,
      })
    } else if (g.flag === "unclear") {
      alerts.push({
        type: "unclear_exercise",
        severity: "low",
        patientId: g.patientId,
        patientName: pName(g.patientId),
        exerciseId: g.exerciseId,
        exerciseName: name,
        count: dates.length,
        lastDate: maxDate(dates),
        message: `Pacjent nie rozumie ćwiczenia „${name ?? "?"}”`,
      })
    }
  }

  // Sesje: grupujemy po pacjencie.
  const byPatient = new Map<string, AlertSessionRow[]>()
  for (const s of sessions) {
    const arr = byPatient.get(s.patient_id) ?? []
    arr.push(s)
    byPatient.set(s.patient_id, arr)
  }
  for (const [patientId, rows] of byPatient) {
    const tooHard = rows.filter((r) => r.difficulty >= 5)
    if (tooHard.length >= opts.sessionThreshold) {
      alerts.push({
        type: "too_hard_sessions",
        severity: "medium",
        patientId,
        patientName: pName(patientId),
        exerciseId: null,
        exerciseName: null,
        count: tooHard.length,
        lastDate: maxDate(tooHard.map((r) => r.session_date)),
        message: `${tooHard.length} ${plSessions(tooHard.length)} ocenione jako „Za ciężko” — rozważ zmniejszenie obciążenia`,
      })
    }
    const worse = rows.filter((r) => r.feeling === "worse")
    if (worse.length >= opts.sessionThreshold) {
      alerts.push({
        type: "feeling_worse",
        severity: "medium",
        patientId,
        patientName: pName(patientId),
        exerciseId: null,
        exerciseName: null,
        count: worse.length,
        lastDate: maxDate(worse.map((r) => r.session_date)),
        message: `Pacjent ${worse.length}× czuł się gorzej po treningu`,
      })
    }
    const commented = rows.filter((r) => r.comment && r.comment.trim())
    if (commented.length) {
      const latest = commented.reduce((a, b) => (b.session_date > a.session_date ? b : a))
      const text = latest.comment!.trim()
      alerts.push({
        type: "patient_comment",
        severity: "low",
        patientId,
        patientName: pName(patientId),
        exerciseId: null,
        exerciseName: null,
        count: commented.length,
        lastDate: latest.session_date,
        message: `Komentarz: „${text.length > 120 ? text.slice(0, 117) + "…" : text}”`,
      })
    }
  }

  return alerts.sort(
    (a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity] || b.lastDate.localeCompare(a.lastDate)
  )
}
