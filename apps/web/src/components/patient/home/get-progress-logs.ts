import { createServiceClient } from "@/lib/supabase/service"
import type { ProgressLog } from "@/lib/analytics/patient-progress"

const PAGE = 1000
const MAX_PAGES = 8

/**
 * Wpisy ćwiczeń pacjenta z ostatnich `days` dni, do statystyk ekranu startowego.
 * Supabase zwraca najwyżej 1000 wierszy na zapytanie, a sumienny pacjent
 * z dwoma programami robi ~30 wpisów dziennie — stąd stronicowanie.
 */
export async function getProgressLogs(patientId: string, days = 90): Promise<ProgressLog[]> {
  const supabase = createServiceClient()
  const since = new Date(Date.now() - days * 86_400_000).toISOString().replace("Z", "")
  const out: ProgressLog[] = []

  for (let page = 0; page < MAX_PAGES; page++) {
    const { data, error } = await supabase
      .from("patient_exercise_logs")
      .select("program_id, program_item_id, pain_after, logged_at")
      .eq("patient_id", patientId)
      .gte("logged_at", since)
      .order("logged_at", { ascending: false })
      .range(page * PAGE, page * PAGE + PAGE - 1)

    if (error || !data) break
    for (const r of data) {
      out.push({
        programId: r.program_id as string,
        programItemId: (r.program_item_id as string | null) ?? null,
        painAfter: (r.pain_after as number | null) ?? null,
        loggedAt: r.logged_at as string,
      })
    }
    if (data.length < PAGE) break
  }

  return out
}
