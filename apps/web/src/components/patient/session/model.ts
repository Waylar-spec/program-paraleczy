// Data shapes and small pure helpers for the patient program screen.

import { repSetSeconds } from "../player/tempo"

export type ExerciseData = {
  id: string
  name: string
  description: string | null
  thumbnail_url: string | null
  animated_gif_url?: string | null
  video_url: string | null
  body_part: string | null
  exercise_type?: string | null
  // Shapes owned by BreathingPlayer / TimedSessionCard.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  breathing_config?: any
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  running_config?: any
  audio_cue_url?: string | null
  default_rest_seconds?: number | null
}

/** Tyle z ćwiczenia wystarczy, żeby policzyć czas treningu. */
export type TimedExercise = Partial<Pick<ExerciseData, "name" | "description" | "exercise_type" | "breathing_config" | "running_config" | "default_rest_seconds">> & {
  /** Zamiast opisu, gdy lista szablonów go nie przesyła. */
  both_sides?: boolean
}

export type TimedItem = {
  sets: number | null
  reps: number | null
  duration_seconds: number | null
  rest_seconds?: number | null
  notes: string | null
  exercises: TimedExercise | TimedExercise[] | null
}

export type ExerciseItem = {
  id: string
  order: number
  sets: number | null
  reps: number | null
  duration_seconds: number | null
  rest_seconds?: number | null
  notes: string | null
  exercises: ExerciseData | ExerciseData[] | null
}

type EducationalContent = {
  id: string
  name: string
  type: string
  file_url: string | null
  external_url: string | null
}

export type ContentItem = {
  id: string
  order: number
  educational_content: EducationalContent | EducationalContent[] | null
}

export type Program = {
  id: string
  name: string
  patient_program_items: ExerciseItem[]
  patient_program_content?: ContentItem[]
  status?: string
  /** Ile dni w tygodniu zlecił fizjoterapeuta; null = codziennie. */
  sessions_per_week?: number | null
}

export type PhaseInfo = {
  name: string
  description: string | null
  goals: string | null
  patient_intro: string | null
  rules: string | null
  duration_weeks: number
  protocolName: string
} | null

export function exOf<T>(item: { exercises: T | T[] | null }): T | null {
  return Array.isArray(item.exercises) ? item.exercises[0] ?? null : item.exercises
}

export function contentOf(pc: ContentItem): EducationalContent | null {
  return Array.isArray(pc.educational_content) ? pc.educational_content[0] ?? null : pc.educational_content
}

/** "advice" = porada (np. PEACE & LOVE): kroki do przeczytania, bez timera. */
export type SpecialKind = "breathing" | "running" | "aerobic" | "advice" | null

export function specialKind(ex: TimedExercise | null): SpecialKind {
  if (ex?.exercise_type === "breathing") return "breathing"
  if (ex?.exercise_type !== "running_intervals" && ex?.exercise_type !== "aerobic_session") return null
  if (ex.running_config && !ex.running_config.totalMinutes) return "advice"
  return ex.exercise_type === "running_intervals" ? "running" : "aerobic"
}

/** Długość oddechówki, marszu czy biegu: najpierw czas z programu pacjenta,
 * potem domyślny z ćwiczenia. Porady nie mają czasu (0). */
export function specialSeconds(item: TimedItem): number {
  const ex = exOf(item)
  const kind = specialKind(ex)
  if (!kind || kind === "advice") return 0
  if (item.duration_seconds && item.duration_seconds > 0) return item.duration_seconds
  if (kind !== "breathing") return (ex?.running_config?.totalMinutes ?? 5) * 60
  const cfg = ex?.breathing_config
  if (cfg?.sessionDuration) return cfg.sessionDuration
  const cycle = ((cfg?.phases ?? []) as { duration: number }[]).reduce((s, p) => s + p.duration, 0)
  return cycle && cfg?.sessionCycles ? Math.round(cycle * cfg.sessionCycles) : 300
}

/** "45 s", "2 min", "1:30 min". */
export function formatSeconds(sec: number): string {
  if (sec < 60) return `${sec} s`
  const m = Math.floor(sec / 60)
  const s = sec % 60
  return s ? `${m}:${String(s).padStart(2, "0")} min` : `${m} min`
}

/** Compact prescription for a list row: "3 × 10", "2 × 45 s",
 * "3 × 15 × 5 s" (holds), or the session length for breathing/cardio. */
export function formatParams(item: ExerciseItem): string {
  const ex = exOf(item)
  const kind = specialKind(ex)
  if (kind === "advice") return item.reps ? `${item.sets && item.sets > 1 ? `${item.sets} × ` : ""}${item.reps}` : "Porada"
  if (kind) return `${Math.max(1, Math.round(specialSeconds(item) / 60))} min`
  const reps = item.reps && item.reps > 0 ? item.reps : null
  const dur = item.duration_seconds && item.duration_seconds > 0 ? item.duration_seconds : null
  const parts: string[] = []
  if (item.sets && item.sets > 1) parts.push(String(item.sets))
  if (reps && dur && reps > 1) parts.push(String(reps), formatSeconds(dur))
  else if (dur) parts.push(formatSeconds(dur))
  else if (reps) parts.push(String(reps))
  if (parts.length === 1 && !dur && reps) return `${reps} powt.`
  return parts.join(" × ")
}

/** Rest between sets: the program's own (0 = none), else the exercise default, else 30 s. */
export function restSecondsOf(item: TimedItem): number {
  return Math.min(180, Math.max(0, item.rest_seconds ?? exOf(item)?.default_rest_seconds ?? 30))
}

/**
 * Rough session length in seconds, mirroring how the guided WorkoutPlayer
 * paces a session so the two screens agree:
 * - 10 s to get into position before each exercise,
 * - per set: reps × hold (+ 2–3 s release between holds) for holds,
 *   the hold time for timed sets, or the time the reps take (player/tempo),
 * - rest between sets: the program's rest, else the exercise default,
 *   else 30 s (capped at 3 min).
 * Breathing and cardio use specialSeconds(); advice takes no time.
 */
export function estimateItemSeconds(item: TimedItem): number {
  const ex = exOf(item)
  const kind = specialKind(ex)
  if (kind) return specialSeconds(item)

  const sets = Math.max(1, item.sets ?? 1)
  const reps = item.reps && item.reps > 0 ? item.reps : null
  const hold = item.duration_seconds && item.duration_seconds > 0 ? item.duration_seconds : null
  const rest = restSecondsOf(item)
  let perSet: number
  if (reps && hold && reps > 1) perSet = reps * hold + (reps - 1) * (hold >= 10 ? 3 : 2)
  else if (hold) perSet = hold
  else perSet = repSetSeconds(reps, ex, item.notes)
  return 10 + sets * perSet + (sets - 1) * rest
}

export function estimateMinutes(items: TimedItem[]): number {
  const sec = items.reduce((sum, it) => sum + estimateItemSeconds(it), 0)
  return Math.max(1, Math.round(sec / 60))
}

/** Polish plural: 1 ćwiczenie, 2–4 ćwiczenia (not 12–14), else ćwiczeń. */
export function plural(n: number, one: string, few: string, many: string): string {
  if (n === 1) return one
  const d = n % 10
  const t = n % 100
  return d >= 2 && d <= 4 && (t < 12 || t > 14) ? few : many
}

/** Consecutive items of the same exercise read as one row marked ×N,
 * the way Fizjofy lists a routine. Non-adjacent repeats stay separate. */
export function groupConsecutive(items: ExerciseItem[]): ExerciseItem[][] {
  const groups: ExerciseItem[][] = []
  for (const item of items) {
    const last = groups[groups.length - 1]
    const id = exOf(item)?.id
    if (last && id && exOf(last[0])?.id === id) last.push(item)
    else groups.push([item])
  }
  return groups
}
