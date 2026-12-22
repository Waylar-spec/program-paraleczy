import "server-only"
import { unstable_cache } from "next/cache"
import { createServiceClient } from "@/lib/supabase/service"
import { estimateMinutes, type TimedItem } from "@/components/patient/session/model"

const TIMED_ITEM = "sets, reps, duration_seconds, rest_seconds, notes, exercises(name, description, exercise_type, breathing_config, running_config, default_rest_seconds)"

/** Czas treningu (min) dla szablonów widocznych dla terapeuty: id szablonu → minuty. */
export const loadTemplateMinutes = unstable_cache(
  async (userId: string): Promise<Record<string, number>> => {
    const { data } = await createServiceClient()
      .from("program_templates")
      .select(`id, program_template_items(${TIMED_ITEM})`)
      .or(`practitioner_id.eq.${userId},is_public.eq.true`)
    return Object.fromEntries(
      (data ?? []).flatMap((t) => {
        const items = t.program_template_items as unknown as TimedItem[]
        return items.length ? [[t.id, estimateMinutes(items)]] : []
      }),
    )
  },
  ["template-minutes"],
  { tags: ["templates", "exercises"], revalidate: 120 },
)

/** To samo dla programów pacjenta. Wołaj tylko z programami, do których terapeuta ma dostęp. */
export async function loadProgramMinutes(programIds: string[]): Promise<Record<string, number>> {
  if (programIds.length === 0) return {}
  const { data } = await createServiceClient()
    .from("patient_programs")
    .select(`id, patient_program_items(${TIMED_ITEM})`)
    .in("id", programIds)
  return Object.fromEntries(
    (data ?? []).flatMap((p) => {
      const items = p.patient_program_items as unknown as TimedItem[]
      return items.length ? [[p.id, estimateMinutes(items)]] : []
    }),
  )
}
