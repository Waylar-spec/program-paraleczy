"use server"

import { revalidatePath, revalidateTag, unstable_cache } from "next/cache"
import { createClient, getAuthUser } from "@/lib/supabase/server"
import { createServiceClient } from "@/lib/supabase/service"
import type { PhaseLink } from "@/lib/template-groups"
import { estimateMinutes } from "@/components/patient/session/model"
import { trainsBothSides } from "@/components/patient/player/tempo"

// ─── Cached query ─────────────────────────────────────────────────────────────

async function _fetchTemplates(userId: string) {
  const sb = createServiceClient()
  const { data } = await sb
    .from("program_templates")
    .select(`
      id,
      name,
      description,
      body_part,
      program_template_items (
        id,
        order,
        sets,
        reps,
        duration_seconds,
        rest_seconds,
        notes,
        exercises (
          id,
          name,
          body_part,
          description,
          thumbnail_url,
          animated_gif_url,
          exercise_type,
          breathing_config,
          running_config,
          default_rest_seconds
        )
      )
    `)
    .or(`practitioner_id.eq.${userId},is_public.eq.true`)
    .order("created_at", { ascending: false })
  // Opisy ćwiczeń zostają na serwerze: do liczenia czasu wystarcza informacja o obu stronach
  return (data ?? []).map((t) => {
    const items = t.program_template_items.map((item) => {
      const found = Array.isArray(item.exercises) ? item.exercises[0] : item.exercises
      if (!found) return { ...item, exercises: null }
      const { description, ...ex } = found as Omit<typeof item.exercises[number], never>
      return { ...item, exercises: { ...ex, both_sides: trainsBothSides({ name: ex.name, description }) } }
    })
    return { ...t, program_template_items: items, minutes: items.length ? estimateMinutes(items) : null }
  })
}

const _cachedFetchTemplates = unstable_cache(
  _fetchTemplates,
  ["templates-v2"],
  { tags: ["templates"], revalidate: 120 },
)

export async function getTemplates() {
  const user = await getAuthUser()
  if (!user) return []
  return _cachedFetchTemplates(user.id)
}

/** Do których protokołów i faz podpięte są szablony (do grupowania w bibliotece). */
export async function getTemplatePhaseLinks(templateIds: string[]): Promise<PhaseLink[]> {
  const user = await getAuthUser()
  if (!user || templateIds.length === 0) return []
  const { data } = await createServiceClient()
    .from("protocol_phases")
    .select("template_id, order, name, protocol_id, rehabilitation_protocols!inner(name, practitioner_id, is_public)")
    .not("template_id", "is", null)
    .order("order")
  const own = new Set(templateIds)
  return (data ?? []).flatMap((r) => {
    const protocol = Array.isArray(r.rehabilitation_protocols) ? r.rehabilitation_protocols[0] : r.rehabilitation_protocols
    if (!r.template_id || !own.has(r.template_id) || !protocol) return []
    if (protocol.practitioner_id !== user.id && !protocol.is_public) return []
    return [{ templateId: r.template_id, order: r.order, phaseName: r.name, protocolId: r.protocol_id, protocolName: protocol.name }]
  })
}

export async function getTemplate(id: string) {
  const user = await getAuthUser()
  if (!user) return null

  const sb = createServiceClient()

  // Main query — without tables that may lack permissions
  const { data, error } = await sb
    .from("program_templates")
    .select(`
      *,
      program_template_items (
        id,
        order,
        sets,
        reps,
        duration_seconds,
        rest_seconds,
        notes,
        exercises (
          id,
          name,
          description,
          body_part,
          category,
          difficulty,
          thumbnail_url,
          animated_gif_url,
          video_url,
          exercise_type,
          breathing_config,
          running_config,
          step_images,
          default_sets,
          default_reps,
          default_duration_seconds,
          default_rest_seconds
        )
      )
    `)
    .or(`practitioner_id.eq.${user.id},is_public.eq.true`)
    .eq("id", id)
    .single()

  if (error) return null

  // Fetch content separately — table may lack service_role grant
  let templateContent: any[] = []
  try {
    const { data: contentData } = await sb
      .from("program_template_content")
      .select("id, order, content_id, educational_content ( id, name, type, file_url, external_url )")
      .eq("template_id", id)
      .order("order", { ascending: true })
    templateContent = contentData ?? []
  } catch { /* table may not be accessible */ }

  // Fetch surveys separately
  let templateSurveys: any[] = []
  try {
    const { data: surveysData } = await (sb as any)
      .from("program_template_surveys")
      .select("id, survey_id, schedule, order, surveys ( id, name, description, is_public, practitioner_id )")
      .eq("template_id", id)
      .order("order", { ascending: true })
    templateSurveys = surveysData ?? []
  } catch { /* table may not exist yet */ }

  // Fetch template supplements
  let templateSupplements: any[] = []
  try {
    const { data: suppData } = await sb
      .from("program_template_supplements")
      .select("id, supplement_id, notes, supplements ( id, formeds_handle, name, product_type, image_url, price )")
      .eq("template_id", id)
      .order("created_at", { ascending: true })
    templateSupplements = suppData ?? []
  } catch { /* table may not exist yet */ }

  return { ...data, program_template_content: templateContent, program_template_surveys: templateSurveys, program_template_supplements: templateSupplements }
}

export async function createTemplate(formData: {
  name: string
  description?: string
  bodyPart?: string
}) {
  const supabase = await createClient()
  const user = await getAuthUser()
  if (!user) throw new Error("Brak autoryzacji")

  const { data, error } = await supabase
    .from("program_templates")
    .insert({
      practitioner_id: user.id,
      name: formData.name,
      description: formData.description || null,
      body_part: formData.bodyPart || null,
    })
    .select()
    .single()

  if (error) throw new Error(error.message)
  revalidateTag("templates", "max")
  revalidatePath("/biblioteka/szablony")
  return data
}

export async function addExerciseToTemplate(templateId: string, exerciseId: string, params: {
  sets?: number
  reps?: number
  duration?: number
  rest?: number
  notes?: string
  order: number
}) {
  const user = await getAuthUser()
  if (!user) throw new Error("Brak autoryzacji")

  const sb = createServiceClient()
  const { error } = await sb
    .from("program_template_items")
    .insert({
      template_id: templateId,
      exercise_id: exerciseId,
      order: params.order,
      sets: params.sets || null,
      reps: params.reps || null,
      duration_seconds: params.duration || null,
      rest_seconds: params.rest ?? null,
      notes: params.notes || null,
    })

  if (error) throw new Error(error.message)
  revalidateTag("templates", "max")
  revalidatePath(`/biblioteka/szablony/${templateId}`)
}

export async function removeExerciseFromTemplate(itemId: string, templateId: string) {
  const user = await getAuthUser()
  if (!user) throw new Error("Brak autoryzacji")

  const sb = createServiceClient()
  const { error } = await sb
    .from("program_template_items")
    .delete()
    .eq("id", itemId)

  if (error) throw new Error(error.message)
  revalidateTag("templates", "max")
  revalidatePath(`/biblioteka/szablony/${templateId}`)
}

export async function addContentToTemplate(templateId: string, contentId: string) {
  const user = await getAuthUser()
  if (!user) throw new Error("Brak autoryzacji")

  const sb = createServiceClient()
  const { data: existing } = await sb
    .from("program_template_content")
    .select("order")
    .eq("template_id", templateId)
    .order("order", { ascending: false })
    .limit(1)

  const nextOrder = ((existing?.[0]?.order as number | undefined) ?? 0) + 1

  const { error } = await sb
    .from("program_template_content")
    .insert({ template_id: templateId, content_id: contentId, order: nextOrder })

  if (error) throw new Error(error.message)
  revalidateTag("templates", "max")
  revalidatePath(`/biblioteka/szablony/${templateId}`)
}

export async function removeContentFromTemplate(templateId: string, contentId: string) {
  const user = await getAuthUser()
  if (!user) throw new Error("Brak autoryzacji")

  const sb = createServiceClient()
  const { error } = await sb
    .from("program_template_content")
    .delete()
    .eq("template_id", templateId)
    .eq("content_id", contentId)

  if (error) throw new Error(error.message)
  revalidateTag("templates", "max")
  revalidatePath(`/biblioteka/szablony/${templateId}`)
}

export async function updateTemplate(templateId: string, params: {
  name?: string
  description?: string
  bodyPart?: string
}) {
  const supabase = await createClient()
  const user = await getAuthUser()
  if (!user) throw new Error("Brak autoryzacji")

  const { error } = await supabase
    .from("program_templates")
    .update({
      ...(params.name !== undefined && { name: params.name }),
      ...(params.description !== undefined && { description: params.description }),
      ...(params.bodyPart !== undefined && { body_part: params.bodyPart }),
    })
    .eq("id", templateId)
    .eq("practitioner_id", user.id)

  if (error) throw new Error(error.message)
  revalidateTag("templates", "max")
  revalidatePath("/biblioteka/szablony")
  revalidatePath(`/biblioteka/szablony/${templateId}`)
}

export async function addSurveyToTemplate(templateId: string, surveyId: string, schedule: string = "on_start") {
  const user = await getAuthUser()
  if (!user) throw new Error("Brak autoryzacji")

  const sb = createServiceClient()
  const { data: existing } = await (sb as any)
    .from("program_template_surveys")
    .select("order")
    .eq("template_id", templateId)
    .order("order", { ascending: false })
    .limit(1)

  const nextOrder = ((existing?.[0]?.order as number | undefined) ?? 0) + 1

  const { error } = await (sb as any)
    .from("program_template_surveys")
    .insert({ template_id: templateId, survey_id: surveyId, schedule, order: nextOrder })

  if (error) throw new Error(error.message)
  revalidateTag("templates", "max")
  revalidatePath(`/biblioteka/szablony/${templateId}`)
}

export async function removeSurveyFromTemplate(templateId: string, surveyId: string) {
  const user = await getAuthUser()
  if (!user) throw new Error("Brak autoryzacji")

  const sb = createServiceClient()
  const { error } = await (sb as any)
    .from("program_template_surveys")
    .delete()
    .eq("template_id", templateId)
    .eq("survey_id", surveyId)

  if (error) throw new Error(error.message)
  revalidateTag("templates", "max")
  revalidatePath(`/biblioteka/szablony/${templateId}`)
}

export async function updateTemplateItem(itemId: string, templateId: string, params: {
  sets?: number | null
  reps?: number | null
  duration?: number | null
  rest?: number | null
  notes?: string | null
}) {
  const user = await getAuthUser()
  if (!user) throw new Error("Brak autoryzacji")

  const sb = createServiceClient()
  const { error } = await sb
    .from("program_template_items")
    .update({
      sets: params.sets,
      reps: params.reps,
      duration_seconds: params.duration,
      rest_seconds: params.rest,
      notes: params.notes,
    })
    .eq("id", itemId)

  if (error) throw new Error(error.message)
  revalidateTag("templates", "max")
  revalidatePath(`/biblioteka/szablony/${templateId}`)
}

export async function addSupplementToTemplate(templateId: string, supplementId: string, notes?: string) {
  const user = await getAuthUser()
  if (!user) throw new Error("Brak autoryzacji")

  const sb = createServiceClient()
  const { error } = await sb
    .from("program_template_supplements")
    .insert({ template_id: templateId, supplement_id: supplementId, notes: notes || null })

  if (error) throw new Error(error.message)
  revalidatePath(`/biblioteka/szablony/${templateId}`)
}

export async function removeSupplementFromTemplate(templateId: string, supplementId: string) {
  const user = await getAuthUser()
  if (!user) throw new Error("Brak autoryzacji")

  const sb = createServiceClient()
  const { error } = await sb
    .from("program_template_supplements")
    .delete()
    .eq("template_id", templateId)
    .eq("supplement_id", supplementId)

  if (error) throw new Error(error.message)
  revalidatePath(`/biblioteka/szablony/${templateId}`)
}

export async function deleteTemplate(templateId: string) {
  const supabase = await createClient()
  const user = await getAuthUser()
  if (!user) throw new Error("Brak autoryzacji")

  const { error } = await supabase
    .from("program_templates")
    .delete()
    .eq("id", templateId)
    .eq("practitioner_id", user.id)

  if (error) throw new Error(error.message)
  revalidateTag("templates", "max")
  revalidatePath("/biblioteka/szablony")
}
