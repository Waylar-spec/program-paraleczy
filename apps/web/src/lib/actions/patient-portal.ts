"use server"

import { createServiceClient } from "@/lib/supabase/service"
import { withMigratedMedia } from "@/lib/media-migration"
import { warsawDayStartUtc } from "@/lib/dates"

export async function getPatientByCode(code: string) {
  const supabase = createServiceClient()

  const { data, error } = await supabase
    .from("patients")
    .select("id, first_name, last_name, birth_year")
    .eq("access_code", code.toUpperCase())
    .is("archived_at", null)
    .single()

  if (error || !data) return null

  // update last_seen_at
  await supabase
    .from("patients")
    .update({ last_seen_at: new Date().toISOString() })
    .eq("id", data.id)

  return data
}

/**
 * Sprawdzenie kodu na ekranie logowania. Zwraca tylko tak/nie — wcześniej formularz
 * wołał getPatientByCode, więc każdy zgadujący kod dostawał imię, nazwisko i rok urodzenia.
 */
export async function verifyAccessCode(code: string): Promise<boolean> {
  const normalized = code.trim().toUpperCase()
  if (!/^[A-Z0-9]{8}$/.test(normalized)) return false
  return (await getPatientByCode(normalized)) !== null
}

export async function getPatientPrograms(patientId: string) {
  const supabase = createServiceClient()

  const { data, error } = await supabase
    .from("patient_programs")
    .select(`
      id, name, status, start_date, end_date, created_at, template_id, sessions_per_week,
      patient_program_items(
        id, order, sets, reps, duration_seconds, rest_seconds, notes,
        exercises(id, name, description, thumbnail_url, animated_gif_url, video_url, body_part, exercise_type, breathing_config, running_config, audio_cue_url, default_rest_seconds)
      ),
      patient_program_content(
        id, order,
        educational_content(id, name, type, file_url, external_url)
      )
    `)
    .eq("patient_id", patientId)
    .order("created_at", { ascending: false })

  if (error) return []
  return data.map((p) => ({
    ...p,
    patient_program_items: p.patient_program_items.map((i) => ({
      ...i,
      exercises: Array.isArray(i.exercises) ? i.exercises.map((e) => withMigratedMedia(e)) : i.exercises && withMigratedMedia(i.exercises),
    })),
  }))
}

export async function logExercise(params: {
  kod: string
  programId: string
  programItemId: string
  completedSets: number
  completedReps: number | null
  painAfter: number | null
  notes?: string
}) {
  const supabase = createServiceClient()

  // Akcja jest publicznym endpointem: pacjenta wyznacza kod dostępu (nie id), ćwiczenie musi
  // należeć do programu, a program do tego pacjenta; wartości muszą mieć sens.
  const { data: item } = await supabase
    .from("patient_program_items")
    .select("id, program_id, patient_programs!inner(patient_id, patients!inner(access_code, archived_at))")
    .eq("id", params.programItemId)
    .eq("program_id", params.programId)
    .maybeSingle()
  const owner = item?.patient_programs as unknown as { patient_id: string; patients: { access_code: string; archived_at: string | null } } | null
  if (!item || !owner || owner.patients.access_code !== params.kod.toUpperCase() || owner.patients.archived_at) {
    throw new Error("Nie znaleziono ćwiczenia")
  }
  const intIn = (v: number | null, min: number, max: number) =>
    v === null || (Number.isInteger(v) && v >= min && v <= max)
  if (!intIn(params.completedSets, 0, 100) || !intIn(params.completedReps, 0, 1000) || !intIn(params.painAfter, 0, 10)) {
    throw new Error("Nieprawidłowe dane")
  }

  const { error } = await supabase
    .from("patient_exercise_logs")
    .insert({
      patient_id: owner.patient_id,
      program_id: params.programId,
      program_item_id: params.programItemId,
      completed_sets: params.completedSets,
      completed_reps: params.completedReps,
      pain_after: params.painAfter,
      notes: params.notes?.slice(0, 2000) || null,
    })

  if (error) throw new Error(error.message)
}

/** Ból po treningu, w którym pacjent pominął ostatnie ćwiczenie: dopisz do ostatniego dzisiejszego wpisu. */
export async function saveSessionPain(params: { kod: string; programId: string; pain: number }) {
  const { kod, programId, pain } = params
  if (!(Number.isInteger(pain) && pain >= 0 && pain <= 10)) throw new Error("Nieprawidłowe dane")
  const supabase = createServiceClient()
  const { data: program } = await supabase
    .from("patient_programs")
    .select("id, patient_id, patients!inner(access_code, archived_at)")
    .eq("id", programId)
    .eq("patients.access_code", kod.toUpperCase())
    .is("patients.archived_at", null)
    .maybeSingle()
  if (!program) throw new Error("Nie znaleziono programu")
  const { data: last } = await supabase
    .from("patient_exercise_logs")
    .select("id, pain_after")
    .eq("patient_id", program.patient_id)
    .eq("program_id", programId)
    .gte("logged_at", warsawDayStartUtc())
    .order("logged_at", { ascending: false })
    .limit(1)
    .maybeSingle()
  if (!last || last.pain_after !== null) return
  const { error } = await supabase.from("patient_exercise_logs").update({ pain_after: pain }).eq("id", last.id)
  if (error) throw new Error(error.message)
}

/**
 * „Już zrobione”: odhacza wszystkie ćwiczenia programu, których pacjent dziś jeszcze nie zapisał
 * (ćwiczył z pamięci albo z wydruku). Ból zapisujemy raz, przy ostatnim — tak jak po treningu w aplikacji.
 */
export async function logSessionDone(params: { kod: string; programId: string; pain: number | null }) {
  const { kod, programId, pain } = params
  if (pain !== null && !(Number.isInteger(pain) && pain >= 0 && pain <= 10)) throw new Error("Nieprawidłowe dane")
  const supabase = createServiceClient()

  const { data: program } = await supabase
    .from("patient_programs")
    .select("id, patient_id, patients!inner(access_code, archived_at), patient_program_items(id, order, sets, reps)")
    .eq("id", programId)
    .eq("status", "active")
    .eq("patients.access_code", kod.toUpperCase())
    .is("patients.archived_at", null)
    .maybeSingle()
  if (!program) throw new Error("Nie znaleziono programu")

  const done = new Set(await getTodayLogs(program.patient_id, programId))
  const todo = [...program.patient_program_items].sort((a, b) => a.order - b.order).filter((i) => !done.has(i.id))
  if (todo.length === 0) return

  const { error } = await supabase.from("patient_exercise_logs").insert(
    todo.map((i, idx) => ({
      patient_id: program.patient_id,
      program_id: programId,
      program_item_id: i.id,
      completed_sets: i.sets ?? 1,
      completed_reps: i.reps,
      pain_after: idx === todo.length - 1 ? pain : null,
      notes: "Odhaczone bez aplikacji",
    })),
  )
  if (error) throw new Error(error.message)
}

export async function getPatientProtocolsForPortal(patientId: string) {
  const supabase = createServiceClient()

  const { data, error } = await supabase
    .from("patient_protocols")
    .select(`
      id, status, start_date, current_phase_id, custom_name,
      rehabilitation_protocols(
        id, name, description, total_weeks, body_part,
        protocol_phases(id, order, name, description, goals, patient_intro, rules, duration_weeks, template_id)
      )
    `)
    .eq("patient_id", patientId)
    .order("created_at", { ascending: false })

  if (error || !data) return []

  // Also get patient's programs to link current phase → exercises
  const { data: programs } = await supabase
    .from("patient_programs")
    .select("id, name, template_id, status")
    .eq("patient_id", patientId)
    .eq("status", "active")

  return data.map((pp) => {
    const proto = Array.isArray(pp.rehabilitation_protocols)
      ? pp.rehabilitation_protocols[0]
      : pp.rehabilitation_protocols
    const phases = [...((proto as any)?.protocol_phases ?? [])].sort(
      (a: any, b: any) => a.order - b.order
    )
    const currentPhaseIdx = phases.findIndex((ph: any) => ph.id === pp.current_phase_id)

    // Find a patient_program matching the current phase's template
    const currentPhase = phases[currentPhaseIdx] as any
    const linkedProgram = currentPhase?.template_id
      ? (programs ?? []).find((p) => p.template_id === currentPhase.template_id) ?? null
      : null

    return {
      id: pp.id,
      status: pp.status,
      start_date: pp.start_date,
      current_phase_id: pp.current_phase_id,
      custom_name: (pp as any).custom_name ?? null,
      protocol: proto as any,
      phases: phases as any[],
      currentPhaseIdx,
      linkedProgram,
    }
  })
}

export async function getTodayLogs(patientId: string, programId: string) {
  const supabase = createServiceClient()
  // „Dziś” według czasu polskiego, nie UTC (Vercel) — logged_at to UTC bez strefy
  const dayStart = warsawDayStartUtc()

  const { data } = await supabase
    .from("patient_exercise_logs")
    .select("program_item_id, logged_at")
    .eq("patient_id", patientId)
    .eq("program_id", programId)
    .gte("logged_at", dayStart)

  return (data ?? []).map((l) => l.program_item_id as string)
}
