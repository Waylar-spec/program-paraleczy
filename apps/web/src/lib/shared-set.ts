import "server-only"
import { UUID_RE } from "@/lib/analytics/csv-response"
import { createServiceClient } from "@/lib/supabase/service"
import type { ContentItem, ExerciseItem } from "@/components/patient/session/model"

export type SharedSet = {
  id: string
  name: string
  description: string | null
  sessions_per_week: number | null
  items: ExerciseItem[]
  content: ContentItem[]
}

/** Zestaw ćwiczeń z szablonu dla kogoś z kodem QR z wydruku: same ćwiczenia, bez danych pacjentów i terapeuty. */
export async function getSharedSet(id: string): Promise<SharedSet | null> {
  if (!UUID_RE.test(id)) return null
  const { data } = await createServiceClient()
    .from("program_templates")
    .select(`
      id, name, description, sessions_per_week,
      program_template_items(
        id, order, sets, reps, duration_seconds, rest_seconds, notes,
        exercises(id, name, description, thumbnail_url, animated_gif_url, video_url, body_part, exercise_type, breathing_config, running_config, audio_cue_url, default_rest_seconds)
      ),
      program_template_content(id, order, educational_content(id, name, type, file_url, external_url))
    `)
    .eq("id", id)
    .maybeSingle()
  if (!data) return null
  const items = (data.program_template_items as ExerciseItem[]).sort((a, b) => a.order - b.order)
  if (items.length === 0) return null
  return {
    id: data.id,
    name: data.name,
    description: data.description,
    sessions_per_week: data.sessions_per_week,
    items,
    content: data.program_template_content as ContentItem[],
  }
}
