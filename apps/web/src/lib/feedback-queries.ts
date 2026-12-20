import type { SupabaseClient } from "@supabase/supabase-js"
import {
  computeFeedbackAlerts,
  warsawDate,
  type ExerciseFlag,
  type FeedbackAlert,
  type FeedbackAlertOptions,
  type Feeling,
} from "@/lib/feedback"

/**
 * Odczyty informacji zwrotnej po stronie klinicysty. Tylko serwer.
 * Przyjmują klienta Supabase z zewnątrz: akcje w actions/feedback.ts podają klienta z sesją
 * klinicysty (RLS), a inne moduły serwerowe (np. pulpit) mogą podać własnego.
 * Wywołujący odpowiada za to, że `practitionerId` to zalogowany klinicysta.
 */

export interface FeedbackSession {
  id: string
  programId: string
  programName: string | null
  date: string
  difficulty: number
  feeling: Feeling | null
  comment: string | null
}

export interface FlaggedExercise {
  key: string
  exerciseId: string | null
  exerciseName: string
  counts: Record<ExerciseFlag, number>
  total: number
  lastDate: string
  notes: { date: string; flag: ExerciseFlag; note: string }[]
}

export interface PatientFeedback {
  sessions: FeedbackSession[]
  flaggedExercises: FlaggedExercise[]
  comments: FeedbackSession[]
  alerts: FeedbackAlert[]
}

const emptyCounts = (): Record<ExerciseFlag, number> => ({ painful: 0, too_hard: 0, too_easy: 0, unclear: 0 })

function one<T>(v: T | T[] | null | undefined): T | null {
  return Array.isArray(v) ? v[0] ?? null : v ?? null
}

function daysAgo(days: number) {
  const d = new Date()
  d.setDate(d.getDate() - days)
  return warsawDate(d)
}

export async function loadPatientFeedback(
  supabase: SupabaseClient,
  practitionerId: string,
  patientId: string,
  days = 90
): Promise<PatientFeedback | null> {
  const { data: patient } = await supabase
    .from("patients")
    .select("id")
    .eq("id", patientId)
    .eq("practitioner_id", practitionerId)
    .maybeSingle()
  if (!patient) return null

  const sinceDate = daysAgo(days)
  const [{ data: sessions }, { data: flags }, alerts] = await Promise.all([
    supabase
      .from("patient_session_feedback")
      .select("id, program_id, session_date, difficulty, feeling, comment, patient_programs(name)")
      .eq("patient_id", patientId)
      .gte("session_date", sinceDate)
      .order("session_date", { ascending: true }),
    supabase
      .from("patient_exercise_feedback")
      .select("exercise_id, program_item_id, flag, note, session_date, exercises(name)")
      .eq("patient_id", patientId)
      .gte("session_date", sinceDate)
      .order("session_date", { ascending: false }),
    loadFeedbackAlerts(supabase, practitionerId, { patientId }),
  ])

  const sessionRows: FeedbackSession[] = (sessions ?? []).map((s) => ({
    id: s.id,
    programId: s.program_id,
    programName: one(s.patient_programs as { name: string } | { name: string }[] | null)?.name ?? null,
    date: s.session_date,
    difficulty: s.difficulty,
    feeling: s.feeling as Feeling | null,
    comment: s.comment,
  }))

  const groups = new Map<string, FlaggedExercise>()
  for (const f of flags ?? []) {
    const key = f.exercise_id ?? f.program_item_id ?? "unknown"
    const g: FlaggedExercise = groups.get(key) ?? {
      key,
      exerciseId: f.exercise_id,
      exerciseName: one(f.exercises as { name: string } | { name: string }[] | null)?.name ?? "Usunięte ćwiczenie",
      counts: emptyCounts(),
      total: 0,
      lastDate: f.session_date,
      notes: [],
    }
    const flag = f.flag as ExerciseFlag
    g.counts[flag] += 1
    g.total += 1
    if (f.session_date > g.lastDate) g.lastDate = f.session_date
    if (f.note) g.notes.push({ date: f.session_date, flag, note: f.note })
    groups.set(key, g)
  }

  const flaggedExercises = [...groups.values()].sort(
    (a, b) => b.counts.painful - a.counts.painful || b.total - a.total || b.lastDate.localeCompare(a.lastDate)
  )
  const comments = sessionRows.filter((s) => s.comment).reverse().slice(0, 10)

  return { sessions: sessionRows, flaggedExercises, comments, alerts }
}

export async function loadFeedbackAlerts(
  supabase: SupabaseClient,
  practitionerId: string,
  options: FeedbackAlertOptions = {}
): Promise<FeedbackAlert[]> {
  const days = options.days ?? 7
  const sinceDate = daysAgo(days - 1)

  let patientsQuery = supabase
    .from("patients")
    .select("id, first_name, last_name")
    .eq("practitioner_id", practitionerId)
    .is("archived_at", null)
  if (options.patientId) patientsQuery = patientsQuery.eq("id", options.patientId)
  const { data: patients } = await patientsQuery
  if (!patients?.length) return []
  const ids = patients.map((p) => p.id)

  const [{ data: sessions }, { data: flags }] = await Promise.all([
    supabase
      .from("patient_session_feedback")
      .select("patient_id, session_date, difficulty, feeling, comment")
      .in("patient_id", ids)
      .gte("session_date", sinceDate),
    supabase
      .from("patient_exercise_feedback")
      .select("patient_id, exercise_id, program_item_id, flag, session_date, exercises(name)")
      .in("patient_id", ids)
      .gte("session_date", sinceDate),
  ])

  const exercises = new Map<string, string>()
  for (const f of flags ?? []) {
    const ex = one(f.exercises as { name: string } | { name: string }[] | null)
    if (f.exercise_id && ex?.name) exercises.set(f.exercise_id, ex.name)
  }

  return computeFeedbackAlerts(
    sessions ?? [],
    flags ?? [],
    {
      patients: new Map(patients.map((p) => [p.id, `${p.first_name} ${p.last_name}`.trim()])),
      exercises,
    },
    { painfulThreshold: options.painfulThreshold ?? 2, sessionThreshold: options.sessionThreshold ?? 2 }
  )
}
