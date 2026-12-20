"use server"

import { z } from "zod"
import { createServiceClient } from "@/lib/supabase/service"
import { createClient, getAuthUser } from "@/lib/supabase/server"
import {
  COMMENT_MAX,
  FEELING_VALUES,
  FLAG_NOTE_MAX,
  FLAG_VALUES,
  warsawDate,
  type ActionResult,
  type ExerciseFlag,
  type FeedbackAlert,
  type FeedbackAlertOptions,
  type Feeling,
} from "@/lib/feedback"
import { loadFeedbackAlerts, loadPatientFeedback, type PatientFeedback } from "@/lib/feedback-queries"

/**
 * Informacja zwrotna po sesji.
 *
 * Strona pacjenta: akcje przyjmują 8-znakowy KOD dostępu, nie id pacjenta — akcje serwerowe
 * są publicznymi endpointami (jak w patient-chat.ts). Każdy zapis sprawdza, czy program /
 * pozycja programu należy do pacjenta z tego kodu. Zapis przez klienta serwisowego.
 *
 * Strona klinicysty: odczyt klientem z sesją (RLS: tylko pacjenci zalogowanego klinicysty).
 */

// ─── Walidacja ────────────────────────────────────────────────────────────────

const codeSchema = z.string().trim().regex(/^[A-Za-z0-9]{8}$/, "Nieprawidłowy kod")

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Maksymalnie ${max} znaków`)
    .optional()
    .nullable()
    .transform((v) => (v ? v : null))

const sessionFeedbackSchema = z.object({
  programId: z.uuid(),
  difficulty: z.number().int().min(1).max(5),
  feeling: z.enum(FEELING_VALUES).optional().nullable(),
  comment: optionalText(COMMENT_MAX),
})

const flagSchema = z.object({
  programItemId: z.uuid(),
  flag: z.enum(FLAG_VALUES),
  note: optionalText(FLAG_NOTE_MAX),
})

const unflagSchema = z.object({
  programItemId: z.uuid(),
  flag: z.enum(FLAG_VALUES),
})

function firstIssue(e: z.ZodError) {
  return e.issues[0]?.message ?? "Nieprawidłowe dane"
}

// ─── Pomocnicze ───────────────────────────────────────────────────────────────

async function patientByCode(kod: string) {
  const parsed = codeSchema.safeParse(kod)
  if (!parsed.success) return null
  const { data } = await createServiceClient()
    .from("patients")
    .select("id")
    .eq("access_code", parsed.data.toUpperCase())
    .is("archived_at", null)
    .maybeSingle()
  return data
}

async function programBelongsTo(patientId: string, programId: string) {
  const { data } = await createServiceClient()
    .from("patient_programs")
    .select("id")
    .eq("id", programId)
    .eq("patient_id", patientId)
    .maybeSingle()
  return !!data
}

async function itemOfPatient(patientId: string, programItemId: string) {
  const { data } = await createServiceClient()
    .from("patient_program_items")
    .select("id, program_id, exercise_id, patient_programs!inner(patient_id)")
    .eq("id", programItemId)
    .eq("patient_programs.patient_id", patientId)
    .maybeSingle()
  return data as { id: string; program_id: string; exercise_id: string | null } | null
}

// ─── Pacjent ──────────────────────────────────────────────────────────────────

export interface SessionFeedbackInput {
  programId: string
  difficulty: number
  feeling?: Feeling | null
  comment?: string | null
}

/** Ocena sesji. Jedna na program i dzień — ponowne wysłanie tego samego dnia nadpisuje. */
export async function submitSessionFeedback(kod: string, input: SessionFeedbackInput): Promise<ActionResult> {
  const parsed = sessionFeedbackSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) }

  const patient = await patientByCode(kod)
  if (!patient) return { ok: false, error: "Nie znaleziono pacjenta" }
  if (!(await programBelongsTo(patient.id, parsed.data.programId))) {
    return { ok: false, error: "Nie znaleziono programu" }
  }

  const { error } = await createServiceClient()
    .from("patient_session_feedback")
    .upsert(
      {
        patient_id: patient.id,
        program_id: parsed.data.programId,
        session_date: warsawDate(),
        difficulty: parsed.data.difficulty,
        feeling: parsed.data.feeling ?? null,
        comment: parsed.data.comment,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "patient_id,program_id,session_date" }
    )

  if (error) {
    console.error("[feedback] submitSessionFeedback", error.message)
    return { ok: false, error: "Nie udało się zapisać. Spróbuj ponownie." }
  }
  return { ok: true, data: undefined }
}

/** Dzisiejsza ocena sesji (np. żeby nie pytać drugi raz). */
export async function getTodaySessionFeedback(kod: string, programId: string) {
  const patient = await patientByCode(kod)
  if (!patient || !z.uuid().safeParse(programId).success) return null
  const { data } = await createServiceClient()
    .from("patient_session_feedback")
    .select("difficulty, feeling, comment")
    .eq("patient_id", patient.id)
    .eq("program_id", programId)
    .eq("session_date", warsawDate())
    .maybeSingle()
  return data as { difficulty: number; feeling: Feeling | null; comment: string | null } | null
}

export interface ExerciseFlagInput {
  programItemId: string
  flag: ExerciseFlag
  note?: string | null
}

/** Oznacza ćwiczenie (dziś). Ta sama flaga tego samego dnia jest nadpisywana (np. nowa notatka). */
export async function flagExercise(kod: string, input: ExerciseFlagInput): Promise<ActionResult> {
  const parsed = flagSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) }

  const patient = await patientByCode(kod)
  if (!patient) return { ok: false, error: "Nie znaleziono pacjenta" }
  const item = await itemOfPatient(patient.id, parsed.data.programItemId)
  if (!item) return { ok: false, error: "Nie znaleziono ćwiczenia" }

  const { error } = await createServiceClient()
    .from("patient_exercise_feedback")
    .upsert(
      {
        patient_id: patient.id,
        program_id: item.program_id,
        program_item_id: item.id,
        exercise_id: item.exercise_id,
        flag: parsed.data.flag,
        note: parsed.data.note,
        session_date: warsawDate(),
      },
      { onConflict: "patient_id,program_item_id,flag,session_date" }
    )

  if (error) {
    console.error("[feedback] flagExercise", error.message)
    return { ok: false, error: "Nie udało się zapisać. Spróbuj ponownie." }
  }
  return { ok: true, data: undefined }
}

/** Cofnięcie flagi — tylko z dzisiaj; starsza historia zostaje dla fizjoterapeuty. */
export async function unflagExercise(kod: string, input: { programItemId: string; flag: ExerciseFlag }): Promise<ActionResult> {
  const parsed = unflagSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) }

  const patient = await patientByCode(kod)
  if (!patient) return { ok: false, error: "Nie znaleziono pacjenta" }

  const { error } = await createServiceClient()
    .from("patient_exercise_feedback")
    .delete()
    .eq("patient_id", patient.id)
    .eq("program_item_id", parsed.data.programItemId)
    .eq("flag", parsed.data.flag)
    .eq("session_date", warsawDate())

  if (error) {
    console.error("[feedback] unflagExercise", error.message)
    return { ok: false, error: "Nie udało się zapisać. Spróbuj ponownie." }
  }
  return { ok: true, data: undefined }
}

export interface TodayFlag {
  programItemId: string
  flag: ExerciseFlag
  note: string | null
}

/** Dzisiejsze flagi w programie — stan początkowy przycisków <ExerciseFlagButton>. */
export async function getTodayExerciseFlags(kod: string, programId: string): Promise<TodayFlag[]> {
  const patient = await patientByCode(kod)
  if (!patient || !z.uuid().safeParse(programId).success) return []
  const { data } = await createServiceClient()
    .from("patient_exercise_feedback")
    .select("program_item_id, flag, note")
    .eq("patient_id", patient.id)
    .eq("program_id", programId)
    .eq("session_date", warsawDate())
  return (data ?? [])
    .filter((r) => r.program_item_id)
    .map((r) => ({ programItemId: r.program_item_id as string, flag: r.flag as ExerciseFlag, note: r.note }))
}

// ─── Klinicysta ───────────────────────────────────────────────────────────────

export type { FeedbackSession, FlaggedExercise, PatientFeedback } from "@/lib/feedback-queries"

/** Informacja zwrotna jednego pacjenta zalogowanego klinicysty z ostatnich `days` dni (domyślnie 90). */
export async function getPatientFeedback(patientId: string, days = 90): Promise<PatientFeedback | null> {
  const user = await getAuthUser()
  if (!user || !z.uuid().safeParse(patientId).success) return null
  const safeDays = Math.min(Math.max(Math.trunc(days) || 90, 1), 365)
  return loadPatientFeedback(await createClient(), user.id, patientId, safeDays)
}

/**
 * Alerty z informacji zwrotnej dla pacjentów zalogowanego klinicysty — do ponownego użycia
 * na pulpicie. Reguły (okno domyślnie 7 dni):
 *  - high:   to samo ćwiczenie oznaczone „Bolesne” w ≥ 2 różne dni
 *  - medium: ≥ 2 sesje „Za ciężko”; ≥ 2 sesje z samopoczuciem „Gorzej”
 *  - low:    ćwiczenie „Nie rozumiem”; komentarz pacjenta do fizjoterapeuty
 * Posortowane: najpierw ważność, potem najnowsze.
 */
export async function getFeedbackAlerts(options: FeedbackAlertOptions = {}): Promise<FeedbackAlert[]> {
  const user = await getAuthUser()
  if (!user) return []
  if (options.patientId && !z.uuid().safeParse(options.patientId).success) return []
  const days = Math.min(Math.max(Math.trunc(options.days ?? 7) || 7, 1), 90)
  return loadFeedbackAlerts(await createClient(), user.id, { ...options, days })
}
