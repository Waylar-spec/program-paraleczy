"use server"

import { revalidatePath, revalidateTag, unstable_cache } from "next/cache"
import { redirect } from "next/navigation"
import { createClient, getAuthUser } from "@/lib/supabase/server"
import { createServiceClient } from "@/lib/supabase/service"
import { loadTemplateMinutes } from "@/lib/program-minutes"
import { loadProtocolProgress, summarizeProgress, type ProtocolProgressSummary } from "@/lib/analytics/protocol-progress"

// ─── Types ────────────────────────────────────────────────────────────────────

export type Protocol = {
  id: string
  name: string
  description: string | null
  indication: string | null
  total_weeks: number | null
  body_part: string | null
  is_public: boolean
  practitioner_id: string | null
  created_at: string
  protocol_phases: Phase[]
}

export type Phase = {
  id: string
  protocol_id: string
  order: number
  name: string
  description: string | null
  goals: string | null
  duration_weeks: number
  template_id: string | null
  program_templates?: { id: string; name: string } | null
}

// ─── Cached query ─────────────────────────────────────────────────────────────

async function _fetchProtocols(userId: string) {
  const sb = createServiceClient()
  const { data } = await sb
    .from("rehabilitation_protocols")
    .select("id, name, description, indication, total_weeks, body_part, is_public, practitioner_id, created_at, protocol_phases(id, order, name, duration_weeks, template_id)")
    .or(`practitioner_id.eq.${userId},is_public.eq.true`)
    .order("created_at", { ascending: false })
  return data ?? []
}

const _cachedFetchProtocols = unstable_cache(
  _fetchProtocols,
  ["protocols-v2"],
  { tags: ["protocols"], revalidate: 120 },
)

// ─── Queries ─────────────────────────────────────────────────────────────────

export async function getProtocols() {
  const user = await getAuthUser()
  if (!user) return []
  const [protocols, minutes] = await Promise.all([_cachedFetchProtocols(user.id), loadTemplateMinutes(user.id)])
  return protocols.map((p) => ({
    ...p,
    protocol_phases: p.protocol_phases.map((ph) => ({ ...ph, minutes: ph.template_id ? minutes[ph.template_id] ?? null : null })),
  }))
}

export async function getProtocol(id: string) {
  const supabase = await createClient()
  const user = await getAuthUser()
  if (!user) return null

  const sb = createServiceClient()

  const { data, error } = await supabase
    .from("rehabilitation_protocols")
    .select(`
      id, name, description, indication, total_weeks, body_part, is_public, practitioner_id, created_at,
      protocol_phases(id, protocol_id, order, name, description, goals, patient_intro, rules, duration_weeks, template_id,
        program_templates(id, name)
      )
    `)
    .eq("id", id)
    .or(`practitioner_id.eq.${user.id},is_public.eq.true`)
    .single()

  if (error) return null

  // Fetch protocol supplements
  let protocolSupplements: any[] = []
  try {
    const { data: suppData } = await sb
      .from("protocol_supplements")
      .select("id, supplement_id, notes, supplements(id, formeds_handle, name, product_type, image_url, price)")
      .eq("protocol_id", id)
      .order("created_at", { ascending: true })
    protocolSupplements = suppData ?? []
  } catch { /* skip */ }

  return { ...data, protocol_supplements: protocolSupplements }
}

export async function addSupplementToProtocol(protocolId: string, supplementId: string, notes?: string) {
  const user = await getAuthUser()
  if (!user) throw new Error("Brak autoryzacji")
  const sb = createServiceClient()
  const { error } = await sb
    .from("protocol_supplements")
    .insert({ protocol_id: protocolId, supplement_id: supplementId, notes: notes || null })
  if (error) throw new Error(error.message)
  revalidateTag("protocols", "max")
  revalidatePath(`/biblioteka/protokoly/${protocolId}`)
}

export async function removeSupplementFromProtocol(protocolId: string, supplementId: string) {
  const user = await getAuthUser()
  if (!user) throw new Error("Brak autoryzacji")
  const sb = createServiceClient()
  const { error } = await sb
    .from("protocol_supplements")
    .delete()
    .eq("protocol_id", protocolId)
    .eq("supplement_id", supplementId)
  if (error) throw new Error(error.message)
  revalidateTag("protocols", "max")
  revalidatePath(`/biblioteka/protokoly/${protocolId}`)
}

// ─── Mutations ────────────────────────────────────────────────────────────────

export async function createProtocol(formData: {
  name: string
  description?: string
  indication?: string
  bodyPart?: string
  totalWeeks?: number
}) {
  const supabase = await createClient()
  const user = await getAuthUser()
  if (!user) throw new Error("Brak autoryzacji")

  const { data, error } = await supabase
    .from("rehabilitation_protocols")
    .insert({
      practitioner_id: user.id,
      name: formData.name,
      description: formData.description || null,
      indication: formData.indication || null,
      body_part: formData.bodyPart || null,
      total_weeks: formData.totalWeeks || null,
    })
    .select("id")
    .single()

  if (error) throw new Error(error.message)
  // redirect must be outside try/catch — call it after error check
  redirect(`/biblioteka/protokoly/${data.id}`)
}

export async function updateProtocol(id: string, formData: {
  name?: string
  description?: string
  indication?: string
  bodyPart?: string
  totalWeeks?: number
}) {
  const user = await getAuthUser()
  if (!user) throw new Error("Brak autoryzacji")

  // Use service client so system protocols (practitioner_id = null) can also be edited
  const sb = createServiceClient()
  const { error } = await sb
    .from("rehabilitation_protocols")
    .update({
      ...(formData.name && { name: formData.name }),
      ...(formData.description !== undefined && { description: formData.description || null }),
      ...(formData.indication !== undefined && { indication: formData.indication || null }),
      ...(formData.bodyPart !== undefined && { body_part: formData.bodyPart || null }),
      ...(formData.totalWeeks !== undefined && { total_weeks: formData.totalWeeks || null }),
    })
    .eq("id", id)

  if (error) throw new Error(error.message)
  revalidateTag("protocols", "max")
  revalidatePath(`/biblioteka/protokoly/${id}`)
  revalidatePath("/biblioteka/protokoly")
}

export async function deleteProtocol(id: string) {
  const user = await getAuthUser()
  if (!user) throw new Error("Brak autoryzacji")

  const sb = createServiceClient()

  // Verify protocol exists (allow deleting public/system protocols too)
  const { data: proto } = await sb.from("rehabilitation_protocols").select("id").eq("id", id).single()
  if (!proto) throw new Error("Protokół nie istnieje")

  // Cascade: patient_protocols → patient_programs linked via protocol phases
  const { data: patientProtocols } = await sb
    .from("patient_protocols")
    .select("id")
    .eq("protocol_id", id)
  if (patientProtocols?.length) {
    await sb.from("patient_protocols").delete().eq("protocol_id", id)
  }

  // Delete protocol phases (FK from phases to protocol)
  await sb.from("protocol_phases").delete().eq("protocol_id", id)

  const { error } = await sb.from("rehabilitation_protocols").delete().eq("id", id)
  if (error) throw new Error(error.message)
  revalidateTag("protocols", "max")
  revalidatePath("/biblioteka/protokoly")
}

export async function addPhase(protocolId: string, formData: {
  name: string
  description?: string
  goals?: string
  patientIntro?: string
  rules?: string
  durationWeeks: number
  templateId?: string
}) {
  const supabase = await createClient()
  const user = await getAuthUser()
  if (!user) throw new Error("Brak autoryzacji")

  // get current phase count for order
  const { count } = await supabase
    .from("protocol_phases")
    .select("id", { count: "exact", head: true })
    .eq("protocol_id", protocolId)

  const { error } = await supabase
    .from("protocol_phases")
    .insert({
      protocol_id: protocolId,
      order: (count ?? 0) + 1,
      name: formData.name,
      description: formData.description || null,
      goals: formData.goals || null,
      patient_intro: formData.patientIntro || null,
      rules: formData.rules || null,
      duration_weeks: formData.durationWeeks,
      template_id: formData.templateId || null,
    })

  if (error) throw new Error(error.message)
  revalidateTag("protocols", "max")
  revalidatePath(`/biblioteka/protokoly/${protocolId}`)
}

export async function updatePhase(phaseId: string, protocolId: string, formData: {
  name?: string
  description?: string
  goals?: string
  patientIntro?: string
  rules?: string
  durationWeeks?: number
  templateId?: string | null
}) {
  const supabase = await createClient()
  const user = await getAuthUser()
  if (!user) throw new Error("Brak autoryzacji")

  const { error } = await supabase
    .from("protocol_phases")
    .update({
      ...(formData.name && { name: formData.name }),
      ...(formData.description !== undefined && { description: formData.description || null }),
      ...(formData.goals !== undefined && { goals: formData.goals || null }),
      ...(formData.patientIntro !== undefined && { patient_intro: formData.patientIntro || null }),
      ...(formData.rules !== undefined && { rules: formData.rules || null }),
      ...(formData.durationWeeks && { duration_weeks: formData.durationWeeks }),
      ...(formData.templateId !== undefined && { template_id: formData.templateId || null }),
    })
    .eq("id", phaseId)

  if (error) throw new Error(error.message)
  revalidateTag("protocols", "max")
  revalidatePath(`/biblioteka/protokoly/${protocolId}`)
}

export async function deletePhase(phaseId: string, protocolId: string) {
  const supabase = await createClient()
  const user = await getAuthUser()
  if (!user) throw new Error("Brak autoryzacji")

  const { error } = await supabase
    .from("protocol_phases")
    .delete()
    .eq("id", phaseId)

  if (error) throw new Error(error.message)
  revalidateTag("protocols", "max")
  revalidatePath(`/biblioteka/protokoly/${protocolId}`)
}

// ─── Internal helper ──────────────────────────────────────────────────────────
// Creates a patient_program from a phase template. Used by both
// assignProtocolToPatient and advancePhase to avoid duplication.

async function _createPatientProgramFromPhase(
  phase: { template_id: string; duration_weeks: number; name?: string },
  params: { patientId: string; practitionerId: string; startDate: string },
  supabase: Awaited<ReturnType<typeof import("@/lib/supabase/server").createClient>>
) {
  const sb = createServiceClient()
  const { data: template } = await sb
    .from("program_templates")
    .select("name, sessions_per_week, program_template_items(id, exercise_id, order, sets, reps, duration_seconds, rest_seconds, notes), program_template_content(content_id, order)")
    .eq("id", phase.template_id)
    .single()

  if (!template) return null

  const endDate = new Date(
    new Date(params.startDate).getTime() + phase.duration_weeks * 7 * 24 * 60 * 60 * 1000
  ).toISOString().split("T")[0]

  const { data: program } = await supabase
    .from("patient_programs")
    .insert({
      patient_id: params.patientId,
      practitioner_id: params.practitionerId,
      template_id: phase.template_id,
      name: template.name,
      status: "active",
      start_date: params.startDate,
      end_date: endDate,
      sessions_per_week: (template as { sessions_per_week?: number | null }).sessions_per_week ?? null,
    })
    .select("id")
    .single()

  if (!program) return null

  const items = (template.program_template_items as any[] ?? []).map((item) => ({
    program_id: program.id,
    exercise_id: item.exercise_id,
    order: item.order,
    sets: item.sets,
    reps: item.reps,
    duration_seconds: item.duration_seconds,
    rest_seconds: item.rest_seconds,
    notes: item.notes,
  }))
  if (items.length) await supabase.from("patient_program_items").insert(items)

  const contentRows = (template.program_template_content as { content_id: string; order: number }[] ?? []).map((tc) => ({
    program_id: program.id,
    content_id: tc.content_id,
    order: tc.order,
  }))
  if (contentRows.length) await supabase.from("patient_program_content").insert(contentRows)

  // Ankiety z szablonu fazy (wywiad + kwestionariusz na start, kwestionariusz na koniec protokołu)
  const { data: tplSurveys } = await sb
    .from("program_template_surveys")
    .select("survey_id, schedule")
    .eq("template_id", phase.template_id)
  if (tplSurveys?.length) {
    await supabase.from("patient_program_surveys").insert(
      tplSurveys.map((ts: { survey_id: string; schedule: string }) => ({
        program_id: program.id,
        survey_id: ts.survey_id,
        schedule: ts.schedule,
      })),
    )
  }

  return program
}

// Historia zmian faz (patient_protocol_phase_events) — zapis „best effort”:
// jeśli tabela jeszcze nie istnieje, zmiana fazy działa dokładnie jak wcześniej.
/** Ends the patient's active program(s) created from a phase's template, so phases don't overlap. */
async function _closePhasePrograms(
  supabase: Awaited<ReturnType<typeof createClient>>,
  patientId: string,
  templateId: string | null | undefined,
) {
  if (!templateId) return
  const sb = createServiceClient()
  const { data: active } = await sb
    .from("patient_programs")
    .select("id, created_at")
    .eq("patient_id", patientId)
    .eq("template_id", templateId)
    .eq("status", "active")
  const fresh = Date.now() - 2 * 24 * 3600 * 1000
  for (const prog of active ?? []) {
    // Program fazy założony przed chwilą i nieruszony przez pacjenta (np. przypadkowe kliknięcie
    // w fazę) usuwamy, żeby nie zostawał jako „zakończony” śmieć w historii.
    if (new Date(prog.created_at as string).getTime() > fresh && (await _programUntouched(prog.id as string))) {
      await _deleteProgram(prog.id as string)
      continue
    }
    await supabase
      .from("patient_programs")
      .update({ status: "completed", updated_at: new Date().toISOString() })
      .eq("id", prog.id)
  }
}

/** Czy pacjent nic w programie nie zrobił (brak wykonanych ćwiczeń i odpowiedzi na ankiety). */
async function _programUntouched(programId: string) {
  const sb = createServiceClient()
  const logs = await sb.from("patient_exercise_logs").select("id", { count: "exact", head: true }).eq("program_id", programId)
  if (logs.error || (logs.count ?? 0) > 0) return false
  const resp = await sb.from("patient_survey_responses").select("id", { count: "exact", head: true }).eq("program_id", programId)
  if (!resp.error && (resp.count ?? 0) > 0) return false
  return true
}

async function _deleteProgram(programId: string) {
  const sb = createServiceClient()
  await sb.from("patient_program_items").delete().eq("program_id", programId)
  await sb.from("patient_program_content").delete().eq("program_id", programId)
  await sb.from("patient_program_surveys").delete().eq("program_id", programId)
  await sb.from("patient_programs").delete().eq("id", programId)
}

/**
 * Przypisuje program fazy. Jeśli pacjent miał już program tej fazy w tym samym protokole
 * (powrót do fazy), wznawia go zamiast tworzyć drugi taki sam.
 */
async function _activatePhaseProgram(
  phase: { template_id: string; duration_weeks: number },
  params: { patientId: string; practitionerId: string; startDate: string },
  supabase: Awaited<ReturnType<typeof createClient>>,
  sinceIso: string | null,
) {
  if (sinceIso) {
    const { data: prev } = await createServiceClient()
      .from("patient_programs")
      .select("id")
      .eq("patient_id", params.patientId)
      .eq("template_id", phase.template_id)
      .gte("created_at", sinceIso)
      .order("created_at", { ascending: false })
      .limit(1)
    if (prev?.[0]) {
      const endDate = new Date(new Date(params.startDate).getTime() + phase.duration_weeks * 7 * 24 * 60 * 60 * 1000)
        .toISOString()
        .split("T")[0]
      await supabase
        .from("patient_programs")
        .update({ status: "active", start_date: params.startDate, end_date: endDate, updated_at: new Date().toISOString() })
        .eq("id", prev[0].id)
      return prev[0]
    }
  }
  return _createPatientProgramFromPhase(phase, params, supabase)
}

async function _recordPhaseEvent(event: {
  patientProtocolId: string
  phaseId: string | null
  fromPhaseId: string | null
  type: "assigned" | "advanced" | "moved" | "completed"
  practitionerId: string
}) {
  try {
    await createServiceClient().from("patient_protocol_phase_events").insert({
      patient_protocol_id: event.patientProtocolId,
      phase_id: event.phaseId,
      from_phase_id: event.fromPhaseId,
      event_type: event.type,
      practitioner_id: event.practitionerId,
    })
  } catch { /* skip */ }
}

// ─── Patient protocol assignment ──────────────────────────────────────────────

export async function assignProtocolToPatient(patientId: string, protocolId: string, startDate: string, startWeek?: number, customName?: string) {
  const supabase = await createClient()
  const user = await getAuthUser()
  if (!user) throw new Error("Brak autoryzacji")

  const sb2 = createServiceClient()

  // Bez automatycznego maila do pacjenta — link wysyła się ręcznie przyciskiem przy kodzie dostępu
  const { data: allPhases } = await supabase
    .from("protocol_phases")
    .select("id, order, duration_weeks, template_id, name")
    .eq("protocol_id", protocolId)
    .order("order", { ascending: true })

  // Fetch protocol-level supplements
  let protocolSupplements: { supplement_id: string; notes: string | null }[] = []
  try {
    const { data: suppData } = await sb2
      .from("protocol_supplements")
      .select("supplement_id, notes")
      .eq("protocol_id", protocolId)
    protocolSupplements = suppData ?? []
  } catch { /* skip */ }

  const phases = allPhases ?? []

  let startingPhase: { id: string } | null = phases[0] ?? null

  if (startWeek && startWeek > 0 && phases.length > 0) {
    let cumulative = 0
    for (const phase of phases) {
      cumulative += phase.duration_weeks
      if (startWeek <= cumulative) {
        startingPhase = phase
        break
      }
    }
    if (!startingPhase) startingPhase = phases[phases.length - 1]
  }

  const firstPhase = startingPhase as (typeof phases[0] & { template_id?: string | null; name?: string }) | null

  const { data: inserted, error } = await supabase
    .from("patient_protocols")
    .insert({
      patient_id: patientId,
      practitioner_id: user.id,
      protocol_id: protocolId,
      current_phase_id: firstPhase?.id || null,
      start_date: startDate,
      status: "active",
      ...(customName?.trim() ? { custom_name: customName.trim() } : {}),
    })
    .select("id")
    .single()

  if (error) throw new Error(error.message)

  if (inserted?.id) {
    await _recordPhaseEvent({
      patientProtocolId: inserted.id,
      phaseId: firstPhase?.id ?? null,
      fromPhaseId: null,
      type: "assigned",
      practitionerId: user.id,
    })
  }

  // Auto-create a patient_program for the starting phase so the patient can access exercises immediately
  if (firstPhase?.template_id) {
    await _createPatientProgramFromPhase(
      { template_id: firstPhase.template_id, duration_weeks: firstPhase.duration_weeks ?? 4 },
      { patientId, practitionerId: user.id, startDate },
      supabase
    )
  }

  // Auto-prescribe protocol-level supplements
  if (protocolSupplements.length > 0) {
    try {
      const suppRows = protocolSupplements.map((ps) => ({
        patient_id: patientId,
        supplement_id: ps.supplement_id,
        practitioner_id: user.id,
        notes: ps.notes,
      }))
      await sb2.from("patient_supplements").upsert(suppRows, { onConflict: "patient_id,supplement_id", ignoreDuplicates: true })
    } catch { /* skip */ }
  }

  revalidatePath(`/pacjenci/${patientId}`)
}

export async function advancePhase(patientProtocolId: string, patientId: string) {
  const supabase = await createClient()
  const user = await getAuthUser()
  if (!user) throw new Error("Brak autoryzacji")

  const { data: pp } = await supabase
    .from("patient_protocols")
    .select("current_phase_id, protocol_id, created_at")
    .eq("id", patientProtocolId)
    .single()

  if (!pp) throw new Error("Nie znaleziono protokołu pacjenta")

  const { data: allPhases } = await supabase
    .from("protocol_phases")
    .select("id, name, order, template_id, duration_weeks")
    .eq("protocol_id", pp.protocol_id)
    .order("order", { ascending: true })

  const phases = allPhases ?? []

  const currentPhase = pp.current_phase_id
    ? phases.find((p) => p.id === pp.current_phase_id) ?? null
    : null

  const currentOrder = currentPhase?.order ?? -1
  const nextPhase = phases.find((p) => p.order > currentOrder) ?? null

  // Moving on (or finishing) ends the current phase's program.
  await _closePhasePrograms(supabase, patientId, currentPhase?.template_id)

  if (!nextPhase) {
    await supabase
      .from("patient_protocols")
      .update({ status: "completed" })
      .eq("id", patientProtocolId)
    await _recordPhaseEvent({
      patientProtocolId,
      phaseId: null,
      fromPhaseId: currentPhase?.id ?? null,
      type: "completed",
      practitionerId: user.id,
    })
  } else {
    await supabase
      .from("patient_protocols")
      .update({ current_phase_id: nextPhase.id })
      .eq("id", patientProtocolId)
    await _recordPhaseEvent({
      patientProtocolId,
      phaseId: nextPhase.id,
      fromPhaseId: currentPhase?.id ?? null,
      type: "advanced",
      practitionerId: user.id,
    })

    // Auto-assign the phase's exercise template to the patient
    if (nextPhase.template_id) {
      const advanceDate = new Date().toISOString().split("T")[0]
      await _activatePhaseProgram(
        { template_id: nextPhase.template_id, duration_weeks: nextPhase.duration_weeks },
        { patientId, practitionerId: user.id, startDate: advanceDate },
        supabase,
        (pp as { created_at?: string }).created_at ?? null,
      )
    }
  }

  revalidatePath(`/pacjenci/${patientId}`)
}


export async function setPatientPhase(patientProtocolId: string, patientId: string, phaseId: string) {
  const supabase = await createClient()
  const user = await getAuthUser()
  if (!user) throw new Error("Brak autoryzacji")

  const { data: before } = await supabase
    .from("patient_protocols")
    .select("current_phase_id, protocol_id, created_at, status")
    .eq("id", patientProtocolId)
    .eq("practitioner_id", user.id)
    .single()

  if (!before) throw new Error("Nie znaleziono protokołu pacjenta")
  if (before.current_phase_id === phaseId && before.status === "active") return

  // Zamknij programy wszystkich innych faz tego protokołu (nie tylko poprzedniej),
  // żeby po kilku zmianach nie zostawały dwa aktywne programy z jednego protokołu.
  const { data: protoPhases } = await supabase
    .from("protocol_phases")
    .select("id, template_id")
    .eq("protocol_id", before.protocol_id)
  for (const ph of protoPhases ?? []) {
    if (ph.id !== phaseId) await _closePhasePrograms(supabase, patientId, ph.template_id)
  }

  const { error } = await supabase
    .from("patient_protocols")
    .update({ current_phase_id: phaseId, status: "active" })
    .eq("id", patientProtocolId)
    .eq("practitioner_id", user.id)

  if (error) throw new Error(error.message)

  await _recordPhaseEvent({
    patientProtocolId,
    phaseId,
    fromPhaseId: before?.current_phase_id ?? null,
    type: "moved",
    practitionerId: user.id,
  })

  // Auto-assign the target phase's exercise template, same as advancePhase does
  const { data: targetPhase } = await supabase
    .from("protocol_phases")
    .select("template_id, duration_weeks")
    .eq("id", phaseId)
    .single()

  if (targetPhase?.template_id) {
    const setDate = new Date().toISOString().split("T")[0]
    await _activatePhaseProgram(
      { template_id: targetPhase.template_id, duration_weeks: targetPhase.duration_weeks },
      { patientId, practitionerId: user.id, startDate: setDate },
      supabase,
      (before as { created_at?: string }).created_at ?? null,
    )
  }

  revalidatePath(`/pacjenci/${patientId}`)
}

export async function updatePatientProtocol(
  patientProtocolId: string,
  patientId: string,
  data: { customName?: string | null; startDate?: string }
) {
  const supabase = await createClient()
  const user = await getAuthUser()
  if (!user) throw new Error("Brak autoryzacji")

  const updateData: Record<string, unknown> = {}
  if (data.customName !== undefined) updateData.custom_name = data.customName?.trim() || null
  if (data.startDate) updateData.start_date = data.startDate

  if (!Object.keys(updateData).length) return

  const { error } = await supabase
    .from("patient_protocols")
    .update(updateData)
    .eq("id", patientProtocolId)
    .eq("practitioner_id", user.id)

  if (error) throw new Error(error.message)
  revalidatePath(`/pacjenci/${patientId}`)
}

export async function removePatientProtocol(patientProtocolId: string, patientId: string) {
  const supabase = await createClient()
  const user = await getAuthUser()
  if (!user) throw new Error("Brak autoryzacji")

  const { error } = await supabase
    .from("patient_protocols")
    .delete()
    .eq("id", patientProtocolId)
    .eq("practitioner_id", user.id)

  if (error) throw new Error(error.message)
  revalidatePath(`/pacjenci/${patientId}`)
}

export async function getPatientProtocols(patientId: string) {
  const supabase = await createClient()
  const user = await getAuthUser()
  if (!user) return []

  const { data, error } = await supabase
    .from("patient_protocols")
    .select(`
      id, status, start_date, current_phase_id, created_at, custom_name,
      rehabilitation_protocols(id, name, body_part, total_weeks,
        protocol_phases(id, order, name, duration_weeks)
      )
    `)
    .eq("patient_id", patientId)
    .eq("practitioner_id", user.id)
    .order("created_at", { ascending: false })

  if (error) return []

  // Resolve current_phase from the protocol's phases list
  // rehabilitation_protocols comes as array from PostgREST but is always a single object (FK)
  const rows = data.map((pp) => {
    const proto = Array.isArray(pp.rehabilitation_protocols)
      ? pp.rehabilitation_protocols[0]
      : pp.rehabilitation_protocols
    const phases = (proto as { protocol_phases?: { id: string; order: number; name: string; duration_weeks: number }[] })?.protocol_phases ?? []
    const currentPhase = phases.find((ph) => ph.id === pp.current_phase_id) ?? null
    return { ...pp, rehabilitation_protocols: proto, current_phase: currentPhase }
  })

  // Podsumowanie postępu (dzień/tydzień fazy, adherence, ból, gotowość) dla karty protokołu
  let progressById = new Map<string, ProtocolProgressSummary>()
  try {
    const progress = await loadProtocolProgress(rows.map((r) => r.id))
    progressById = new Map(progress.map((p) => [p.patientProtocolId, summarizeProgress(p)]))
  } catch { /* karta działa też bez podsumowania */ }

  return rows.map((r) => ({ ...r, progress: progressById.get(r.id) ?? null }))
}
