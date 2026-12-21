import type { SupabaseClient } from "@supabase/supabase-js"
import { createClient, getAuthUser } from "@/lib/supabase/server"
import { loadExerciseNames } from "@/lib/exercise-names"
import {
  computePatientAdherence,
  type AdherenceLogInput,
  type AdherenceProgramInput,
  type PatientAdherence,
} from "@/lib/analytics/adherence"

/** Supabase zwraca max 1000 wierszy na zapytanie — logi czytamy stronami. */
const PAGE = 1000
const MAX_LOGS = 20_000

/**
 * Dane do sekcji „Współpraca z programem” na profilu pacjenta (widok klinicysty).
 * Tylko programy zalogowanego klinicysty; logi tylko z tych programów.
 * Zwraca null, gdy brak sesji.
 */
export async function getPatientAdherenceStats(patientId: string): Promise<PatientAdherence | null> {
  const supabase = await createClient()
  const user = await getAuthUser()
  if (!user) return null
  return loadPatientAdherence(supabase, patientId, user.id)
}

/** Ładowanie z podanym klientem Supabase (sesja klinicysty albo klient serwisowy w skryptach). */
export async function loadPatientAdherence(
  supabase: SupabaseClient,
  patientId: string,
  practitionerId: string,
  now: Date = new Date()
): Promise<PatientAdherence | null> {
  const { data: programs, error } = await supabase
    .from("patient_programs")
    .select(`
      id, name, status, start_date, end_date, updated_at, sessions_per_week,
      patient_program_items(id, order, exercise_id, sets, reps, duration_seconds)
    `)
    .eq("patient_id", patientId)
    .eq("practitioner_id", practitionerId)
    .order("start_date", { ascending: false })

  if (error || !programs) return null

  const names = await loadExerciseNames(programs.flatMap((p) => (p.patient_program_items ?? []).map((i) => i.exercise_id)))

  const programInputs: AdherenceProgramInput[] = programs.map((p) => ({
    id: p.id,
    name: p.name,
    status: p.status,
    startDate: p.start_date,
    endDate: p.end_date,
    // Brak osobnego pola „wstrzymano od” — najlepsze przybliżenie to ostatnia zmiana programu.
    pausedSince: p.status === "paused" ? p.updated_at : null,
    closedAt: p.status === "completed" ? p.updated_at : null,
    sessionsPerWeek: (p as { sessions_per_week?: number | null }).sessions_per_week ?? null,
    items: [...(p.patient_program_items ?? [])]
      .sort((a, b) => a.order - b.order)
      .map((it) => {
        const name = names.get(it.exercise_id) ?? "Ćwiczenie"
        return {
          id: it.id,
          exerciseId: it.exercise_id,
          name,
          sets: it.sets,
          reps: it.reps,
          durationSeconds: it.duration_seconds,
        }
      }),
  }))

  const logs: AdherenceLogInput[] = []
  const programIds = programInputs.map((p) => p.id)
  if (programIds.length) {
    for (let from = 0; from < MAX_LOGS; from += PAGE) {
      const { data, error: logErr } = await supabase
        .from("patient_exercise_logs")
        .select("id, program_id, program_item_id, logged_at, completed_sets, pain_after")
        .eq("patient_id", patientId)
        .in("program_id", programIds)
        .order("logged_at", { ascending: true })
        .order("id", { ascending: true })
        .range(from, from + PAGE - 1)
      if (logErr || !data) break
      for (const l of data) {
        logs.push({
          programId: l.program_id,
          programItemId: l.program_item_id,
          loggedAt: l.logged_at,
          completedSets: l.completed_sets,
          painAfter: l.pain_after,
        })
      }
      if (data.length < PAGE) break
    }
  }

  return computePatientAdherence(programInputs, logs, { now })
}
