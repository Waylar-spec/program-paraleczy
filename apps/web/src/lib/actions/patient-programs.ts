"use server"

import { revalidatePath } from "next/cache"
import { createClient, getAuthUser } from "@/lib/supabase/server"
import { createServiceClient } from "@/lib/supabase/service"

export async function assignTemplateToPatient(patientId: string, templateId: string, params: {
  startDate: string
  endDate?: string
  name?: string
  notes?: string
  contentIds?: string[]
  /** Ile dni w tygodniu (1–7); brak = z szablonu, a jeśli i tam brak — codziennie. */
  sessionsPerWeek?: number | null
}) {
  const supabase = await createClient()
  const user = await getAuthUser()
  if (!user) throw new Error("Brak autoryzacji")

  const sb = createServiceClient()

  // Bez automatycznego maila do pacjenta — link wysyła się ręcznie przyciskiem przy kodzie dostępu
  const { data: template } = await sb
    .from("program_templates")
    .select("name, sessions_per_week, program_template_items(id, exercise_id, order, sets, reps, duration_seconds, rest_seconds, notes), program_template_content(content_id, order)")
    .eq("id", templateId)
    .single()

  if (!template) throw new Error("Szablon nie istnieje")
  const spw = params.sessionsPerWeek === undefined ? (template as { sessions_per_week?: number | null }).sessions_per_week ?? null : params.sessionsPerWeek

  // Fetch template surveys separately — table may not exist yet
  let templateSurveys: { survey_id: string; schedule: string }[] = []
  try {
    const { data: surveyData } = await (sb as any)
      .from("program_template_surveys")
      .select("survey_id, schedule")
      .eq("template_id", templateId)
    templateSurveys = surveyData ?? []
  } catch {
    // table doesn't exist yet — skip
  }

  // Fetch template supplements
  let templateSupplements: { supplement_id: string; notes: string | null }[] = []
  try {
    const { data: suppData } = await sb
      .from("program_template_supplements")
      .select("supplement_id, notes")
      .eq("template_id", templateId)
    templateSupplements = suppData ?? []
  } catch { /* skip */ }

  // Create patient_program
  const { data: program, error: programError } = await supabase
    .from("patient_programs")
    .insert({
      patient_id: patientId,
      practitioner_id: user.id,
      template_id: templateId,
      name: params.name || template.name,
      status: "active",
      start_date: params.startDate,
      end_date: params.endDate || null,
      sessions_per_week: spw && spw >= 1 && spw <= 7 ? spw : null,
    })
    .select()
    .single()

  if (programError) throw new Error(programError.message)

  // Copy template items to patient_program_items
  if (template.program_template_items?.length) {
    const items = template.program_template_items.map((item: {
      id: string
      exercise_id: string
      order: number
      sets: number | null
      reps: number | null
      duration_seconds: number | null
      rest_seconds: number | null
      notes: string | null
    }) => ({
      program_id: program.id,
      exercise_id: item.exercise_id,
      order: item.order,
      sets: item.sets,
      reps: item.reps,
      duration_seconds: item.duration_seconds,
      rest_seconds: item.rest_seconds,
      notes: item.notes,
    }))

    const { error: itemsError } = await supabase
      .from("patient_program_items")
      .insert(items)

    if (itemsError) throw new Error(itemsError.message)
  }

  // Copy template content + any extra contentIds passed explicitly
  const templateContent: { content_id: string; order: number }[] = (template as any).program_template_content ?? []
  const allContent = [
    ...templateContent.map((c) => ({ contentId: c.content_id, order: c.order })),
    ...(params.contentIds ?? []).map((id, i) => ({ contentId: id, order: templateContent.length + i + 1 })),
  ]
  if (allContent.length) {
    await supabase.from("patient_program_content").insert(
      allContent.map(({ contentId, order }) => ({ program_id: program.id, content_id: contentId, order }))
    )
  }

  // Copy template surveys to patient_program_surveys
  if (templateSurveys.length > 0) {
    const surveyRows = templateSurveys.map((ts: { survey_id: string; schedule: string }) => ({
      program_id: program.id,
      survey_id: ts.survey_id,
      schedule: ts.schedule,
    }))
    await supabase.from("patient_program_surveys").insert(surveyRows)
  }

  // Auto-prescribe template supplements to patient
  if (templateSupplements.length > 0) {
    try {
      const suppRows = templateSupplements.map((ts) => ({
        patient_id: patientId,
        supplement_id: ts.supplement_id,
        practitioner_id: user.id,
        notes: ts.notes,
      }))
      // Use service client to bypass RLS; ignore duplicates
      await sb.from("patient_supplements").upsert(suppRows, { onConflict: "patient_id,supplement_id", ignoreDuplicates: true })
    } catch { /* skip if duplicates or table issues */ }
  }

  revalidatePath(`/pacjenci/${patientId}`)
  return program
}

export async function createQuickProgram(params: {
  patientId: string
  name: string
  startDate: string
  endDate?: string
  exercises: {
    exerciseId: string
    order: number
    sets: number
    reps: number | null
    durationSeconds: number | null
    restSeconds?: number | null
    notes: string
  }[]
  contentIds?: string[]
  saveAsTemplate?: boolean
  supplementIds?: string[]
}) {
  const supabase = await createClient()
  const user = await getAuthUser()
  if (!user) throw new Error("Brak autoryzacji")

  const sb = createServiceClient()

  let templateId: string | null = null

  if (params.saveAsTemplate) {
    const { data: tpl, error: tplError } = await supabase
      .from("program_templates")
      .insert({ practitioner_id: user.id, name: params.name })
      .select("id")
      .single()
    if (tplError) throw new Error(tplError.message)
    templateId = tpl.id

    const tplItems = params.exercises.map((ex) => ({
      template_id: tpl.id,
      exercise_id: ex.exerciseId,
      order: ex.order,
      sets: ex.sets,
      reps: ex.reps,
      duration_seconds: ex.durationSeconds,
      rest_seconds: ex.restSeconds ?? null,
      notes: ex.notes || null,
    }))
    await supabase.from("program_template_items").insert(tplItems)
  }

  const { data: program, error: progError } = await supabase
    .from("patient_programs")
    .insert({
      patient_id: params.patientId,
      practitioner_id: user.id,
      template_id: templateId,
      name: params.name,
      status: "active",
      start_date: params.startDate,
      end_date: params.endDate || null,
    })
    .select("id")
    .single()

  if (progError) throw new Error(progError.message)

  const items = params.exercises.map((ex) => ({
    program_id: program.id,
    exercise_id: ex.exerciseId,
    order: ex.order,
    sets: ex.sets,
    reps: ex.reps,
    duration_seconds: ex.durationSeconds,
    rest_seconds: ex.restSeconds ?? null,
    notes: ex.notes || null,
  }))

  const { error: itemsError } = await supabase.from("patient_program_items").insert(items)
  if (itemsError) throw new Error(itemsError.message)

  if (params.contentIds?.length) {
    const contentRows = params.contentIds.map((contentId, i) => ({
      program_id: program.id,
      content_id: contentId,
      order: i + 1,
    }))
    await supabase.from("patient_program_content").insert(contentRows)
  }

  // Auto-prescribe supplements selected in program builder
  if (params.supplementIds?.length) {
    try {
      const suppRows = params.supplementIds.map((id) => ({
        patient_id: params.patientId,
        supplement_id: id,
        practitioner_id: user.id,
        notes: null,
      }))
      await sb.from("patient_supplements").upsert(suppRows, { onConflict: "patient_id,supplement_id", ignoreDuplicates: true })
    } catch { /* skip if duplicates */ }
  }

  revalidatePath(`/pacjenci/${params.patientId}`)
  return program
}

export async function getPatientProgramWithItems(programId: string) {
  const user = await getAuthUser()
  if (!user) return null

  // Use service client so public exercises (owned by other practitioners)
  // are visible despite RLS on the exercises table
  const sb = createServiceClient()
  const { data } = await sb
    .from("patient_programs")
    .select(`
      id, name, status, start_date, end_date,
      patient_program_items(
        id, order, sets, reps, duration_seconds, rest_seconds, notes,
        exercises(id, name, description, thumbnail_url, body_part, default_sets, default_reps, default_duration_seconds, default_rest_seconds, exercise_type, breathing_config, running_config)
      ),
      patient_program_content(
        id, order, content_id,
        educational_content(id, name, type, file_url, external_url)
      )
    `)
    .eq("id", programId)
    .eq("practitioner_id", user.id)
    .single()

  return data ?? null
}

export async function addContentToPatientProgram(programId: string, patientId: string, contentId: string) {
  const supabase = await createClient()
  const user = await getAuthUser()
  if (!user) throw new Error("Brak autoryzacji")

  const { data: existing } = await supabase
    .from("patient_program_content")
    .select("order")
    .eq("program_id", programId)
    .order("order", { ascending: false })
    .limit(1)

  const nextOrder = ((existing?.[0]?.order as number | undefined) ?? 0) + 1

  const { error } = await supabase
    .from("patient_program_content")
    .insert({ program_id: programId, content_id: contentId, order: nextOrder })

  if (error) throw new Error(error.message)
  revalidatePath(`/pacjenci/${patientId}`)
}

export async function removeContentFromPatientProgram(programId: string, patientId: string, contentId: string) {
  const supabase = await createClient()
  const user = await getAuthUser()
  if (!user) throw new Error("Brak autoryzacji")

  const { error } = await supabase
    .from("patient_program_content")
    .delete()
    .eq("program_id", programId)
    .eq("content_id", contentId)

  if (error) throw new Error(error.message)
  revalidatePath(`/pacjenci/${patientId}`)
}

export async function addExerciseToPatientProgram(programId: string, patientId: string, exercise: {
  exerciseId: string
  sets: number
  reps: number | null
  durationSeconds: number | null
  restSeconds?: number | null
  notes: string
}) {
  const supabase = await createClient()
  const user = await getAuthUser()
  if (!user) throw new Error("Brak autoryzacji")

  const { data: existing } = await supabase
    .from("patient_program_items")
    .select("order")
    .eq("program_id", programId)
    .order("order", { ascending: false })
    .limit(1)

  const nextOrder = ((existing?.[0]?.order as number | undefined) ?? 0) + 1

  const { data, error } = await supabase
    .from("patient_program_items")
    .insert({
      program_id: programId,
      exercise_id: exercise.exerciseId,
      order: nextOrder,
      sets: exercise.sets,
      reps: exercise.reps,
      duration_seconds: exercise.durationSeconds,
      rest_seconds: exercise.restSeconds ?? null,
      notes: exercise.notes || null,
    })
    .select(`id, order, sets, reps, duration_seconds, rest_seconds, notes`)
    .single()

  if (error) throw new Error(error.message)
  // Przez klienta serwisowego: RLS ukrywa ćwiczenia z biblioteki ogólnej.
  const { data: ex } = await createServiceClient()
    .from("exercises")
    .select("id, name, description, thumbnail_url, body_part, default_rest_seconds, exercise_type, breathing_config, running_config")
    .eq("id", exercise.exerciseId)
    .maybeSingle()
  revalidatePath(`/pacjenci/${patientId}`)
  return { ...data, exercises: ex }
}

/**
 * Usuwa ćwiczenie z programu pacjenta. Jeśli pacjent już je wykonywał, wpisy w historii
 * wskazują na tę pozycję i baza nie pozwala jej skasować. Wtedy bez `withHistory` nic nie
 * usuwamy, tylko zwracamy liczbę wykonań do potwierdzenia; z `withHistory` wpisy zostają
 * (data, ból), ale tracą powiązanie z ćwiczeniem.
 */
export async function removePatientProgramItem(
  itemId: string,
  patientId: string,
  withHistory = false
): Promise<{ removed: boolean; doneCount: number }> {
  const supabase = await createClient()
  const user = await getAuthUser()
  if (!user) throw new Error("Brak autoryzacji")

  const { count, error: countError } = await supabase
    .from("patient_exercise_logs")
    .select("id", { count: "exact", head: true })
    .eq("program_item_id", itemId)
  if (countError) throw new Error(countError.message)
  const doneCount = count ?? 0

  if (doneCount > 0) {
    if (!withHistory) return { removed: false, doneCount }
    const { error: unlinkError } = await supabase
      .from("patient_exercise_logs")
      .update({ program_item_id: null })
      .eq("program_item_id", itemId)
    if (unlinkError) throw new Error(unlinkError.message)
  }

  const { error } = await supabase
    .from("patient_program_items")
    .delete()
    .eq("id", itemId)

  if (error) throw new Error(error.message)
  revalidatePath(`/pacjenci/${patientId}`)
  return { removed: true, doneCount }
}

export async function getPatientProgramForPrint(programId: string) {
  const user = await getAuthUser()
  if (!user) return null

  const sb = createServiceClient()
  const { data } = await sb
    .from("patient_programs")
    .select(`
      id, name, status, start_date, end_date, template_id, sessions_per_week,
      patients(first_name, last_name, access_code),
      patient_program_items(
        id, order, sets, reps, duration_seconds, rest_seconds, notes,
        exercises(id, name, description, thumbnail_url, animated_gif_url, video_url, step_images, body_part, default_sets, default_reps, default_duration_seconds, default_rest_seconds, exercise_type, breathing_config, running_config)
      ),
      patient_program_content(
        id, order, content_id,
        educational_content(id, name, type, file_url, external_url)
      )
    `)
    .eq("id", programId)
    .eq("practitioner_id", user.id)
    .single()

  return data ?? null
}

export async function getPatientPrograms(patientId: string) {
  const user = await getAuthUser()
  if (!user) return []

  const sb = createServiceClient()
  const { data, error } = await sb
    .from("patient_programs")
    .select(`
      id, name, status, start_date, end_date, created_at,
      patient_program_items(
        id, order, sets, reps, duration_seconds, notes,
        exercises(id, name, thumbnail_url, description)
      )
    `)
    .eq("patient_id", patientId)
    .eq("practitioner_id", user.id)
    .order("created_at", { ascending: false })

  if (error) return []
  return data
}

export async function deletePatientProgram(programId: string, patientId: string) {
  const supabase = await createClient()
  const user = await getAuthUser()
  if (!user) throw new Error("Brak autoryzacji")

  // Verify ownership before deleting
  const { data: prog } = await supabase
    .from("patient_programs")
    .select("id")
    .eq("id", programId)
    .eq("practitioner_id", user.id)
    .single()
  if (!prog) throw new Error("Program nie istnieje lub brak uprawnień")

  const sb = createServiceClient()

  // Delete exercise logs — no CASCADE on program_id FK
  await sb.from("patient_exercise_logs").delete().eq("program_id", programId)

  // Delete survey responses linked to this program's surveys — no CASCADE
  const { data: programSurveys } = await sb
    .from("patient_program_surveys")
    .select("id")
    .eq("program_id", programId)
  if (programSurveys?.length) {
    await sb
      .from("patient_survey_responses")
      .delete()
      .in("program_survey_id", programSurveys.map((s) => s.id))
  }

  const { error } = await supabase
    .from("patient_programs")
    .delete()
    .eq("id", programId)
    .eq("practitioner_id", user.id)

  if (error) throw new Error(error.message)
  revalidatePath(`/pacjenci/${patientId}`)
}

export async function endPatientProgram(programId: string, patientId: string) {
  const supabase = await createClient()
  const user = await getAuthUser()
  if (!user) throw new Error("Brak autoryzacji")

  const { error } = await supabase
    .from("patient_programs")
    .update({ status: "completed", end_date: new Date().toISOString().split("T")[0] })
    .eq("id", programId)

  if (error) throw new Error(error.message)
  revalidatePath(`/pacjenci/${patientId}`)
}

export async function updatePatientProgramItem(
  itemId: string,
  patientId: string,
  data: { sets?: number | null; reps?: number | null; durationSeconds?: number | null; restSeconds?: number | null; notes?: string | null }
) {
  const supabase = await createClient()
  const user = await getAuthUser()
  if (!user) throw new Error("Brak autoryzacji")

  const { error } = await supabase
    .from("patient_program_items")
    .update({
      ...(data.sets !== undefined && { sets: data.sets }),
      ...(data.reps !== undefined && { reps: data.reps }),
      ...(data.durationSeconds !== undefined && { duration_seconds: data.durationSeconds }),
      ...(data.restSeconds !== undefined && { rest_seconds: data.restSeconds }),
      ...(data.notes !== undefined && { notes: data.notes || null }),
    })
    .eq("id", itemId)

  if (error) throw new Error(error.message)
  revalidatePath(`/pacjenci/${patientId}`)
}

export async function updatePatientProgramName(programId: string, patientId: string, name: string) {
  const supabase = await createClient()
  const user = await getAuthUser()
  if (!user) throw new Error("Brak autoryzacji")

  const { error } = await supabase
    .from("patient_programs")
    .update({ name })
    .eq("id", programId)
    .eq("practitioner_id", user.id)

  if (error) throw new Error(error.message)
  revalidatePath(`/pacjenci/${patientId}`)
}

/** Zmiana częstotliwości programu (ile dni w tygodniu; null = codziennie). */
export async function updatePatientProgramFrequency(programId: string, patientId: string, sessionsPerWeek: number | null) {
  const supabase = await createClient()
  const user = await getAuthUser()
  if (!user) throw new Error("Brak autoryzacji")
  const v = sessionsPerWeek && sessionsPerWeek >= 1 && sessionsPerWeek <= 7 ? Math.round(sessionsPerWeek) : null
  const { error } = await supabase
    .from("patient_programs")
    .update({ sessions_per_week: v })
    .eq("id", programId)
    .eq("practitioner_id", user.id)
  if (error) throw new Error(error.message)
  revalidatePath(`/pacjenci/${patientId}`)
}
