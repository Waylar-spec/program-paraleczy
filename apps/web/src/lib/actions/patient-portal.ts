"use server"

import { createServiceClient } from "@/lib/supabase/service"
import { withMigratedMedia } from "@/lib/media-migration"
import { dbValueToDayKey, toDayKey } from "@/lib/analytics/patient-progress"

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

export async function getPatientPrograms(patientId: string) {
  const supabase = createServiceClient()

  const { data, error } = await supabase
    .from("patient_programs")
    .select(`
      id, name, status, start_date, end_date, created_at, template_id,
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
  patientId: string
  programId: string
  programItemId: string
  completedSets: number
  completedReps: number | null
  painAfter: number | null
  notes?: string
}) {
  const supabase = createServiceClient()

  const { error } = await supabase
    .from("patient_exercise_logs")
    .insert({
      patient_id: params.patientId,
      program_id: params.programId,
      program_item_id: params.programItemId,
      completed_sets: params.completedSets,
      completed_reps: params.completedReps,
      pain_after: params.painAfter,
      notes: params.notes || null,
    })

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
  // "Today" is the patient's day in Poland, not the UTC day (logged_at is stored as UTC
  // without a zone). Fetch a 36 h window, then keep logs whose Warsaw day is today.
  const since = new Date(Date.now() - 36 * 3600 * 1000).toISOString().slice(0, 19)
  const today = toDayKey(new Date())

  const { data } = await supabase
    .from("patient_exercise_logs")
    .select("program_item_id, logged_at")
    .eq("patient_id", patientId)
    .eq("program_id", programId)
    .gte("logged_at", since)

  return (data ?? [])
    .filter((l) => l.logged_at && dbValueToDayKey(l.logged_at as string) === today)
    .map((l) => l.program_item_id as string)
}
