import "server-only"
import { createServiceClient } from "@/lib/supabase/service"

/** Wszystko, czego wydruk programu potrzebuje z bazy — ten sam zakres u terapeuty i u pacjenta. */
export const PRINT_PROGRAM_SELECT = `
  id, name, status, start_date, end_date, template_id, sessions_per_week, practitioner_id,
  patients!inner(first_name, last_name, access_code, archived_at),
  patient_program_items(
    id, order, sets, reps, duration_seconds, rest_seconds, notes,
    exercises(id, name, description, thumbnail_url, animated_gif_url, video_url, step_images, body_part, default_sets, default_reps, default_duration_seconds, default_rest_seconds, exercise_type, breathing_config, running_config)
  ),
  patient_program_content(
    id, order, content_id,
    educational_content(id, name, type, file_url, external_url)
  )
` as const

/** Wydruk po stronie pacjenta: program musi należeć do właściciela tego kodu dostępu. */
export async function getProgramForPrintByCode(kod: string, programId: string) {
  const sb = createServiceClient()
  const { data: program } = await sb
    .from("patient_programs")
    .select(PRINT_PROGRAM_SELECT)
    .eq("id", programId)
    .eq("patients.access_code", kod.toUpperCase())
    .is("patients.archived_at", null)
    .maybeSingle()
  if (!program) return null

  const { data: practitioner } = await sb
    .from("practitioners")
    .select("first_name, last_name, practice_name, practice_address, practice_city")
    .eq("id", program.practitioner_id)
    .maybeSingle()
  return { program, practitioner }
}
