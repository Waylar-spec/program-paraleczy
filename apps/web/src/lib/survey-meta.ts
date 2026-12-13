import { createServiceClient } from "@/lib/supabase/service"

/**
 * Gotowe kwestionariusze (VAS, NDI, DASH…) są globalne: practitioner_id = NULL.
 * Polityka RLS na `surveys` / `survey_questions` przepuszcza tylko własne ankiety klinicysty,
 * więc zwykły klient zwracał dla nich null — profil pacjenta pomijał takie przypisania
 * („Brak przypisanych kwestionariuszy”), a wykres VAS nie znajdował ankiety.
 *
 * Metadane ankiet czytamy więc klientem serwisowym, ale tylko globalne + własne danego klinicysty —
 * tak samo jak biblioteka (_fetchSurveys). Dane pacjenta dalej idą przez RLS.
 */
export type SurveyMeta = {
  id: string
  name: string
  description: string | null
  is_public: boolean
  practitioner_id: string | null
}

export async function getSurveyMeta(userId: string, ids: string[]): Promise<Map<string, SurveyMeta>> {
  const unique = [...new Set(ids)]
  if (!unique.length) return new Map()
  const { data } = await createServiceClient()
    .from("surveys")
    .select("id, name, description, is_public, practitioner_id")
    .in("id", unique)
    .or(`practitioner_id.eq.${userId},practitioner_id.is.null`)
  return new Map((data ?? []).map((s) => [s.id, s as SurveyMeta]))
}

/** Ankiety VAS (globalne + własne) i id ich pierwszego pytania (= ocena bólu 0–10). */
export async function getVasFirstQuestions(userId: string): Promise<Map<string, string>> {
  const sb = createServiceClient()
  const { data: surveys } = await sb
    .from("surveys")
    .select("id")
    .ilike("name", "VAS%")
    .or(`practitioner_id.eq.${userId},practitioner_id.is.null`)
  const ids = (surveys ?? []).map((s) => s.id)
  if (!ids.length) return new Map()
  const { data: questions } = await sb
    .from("survey_questions")
    .select("id, survey_id, order")
    .in("survey_id", ids)
    .order("order", { ascending: true })
  const first = new Map<string, string>()
  for (const q of questions ?? []) if (!first.has(q.survey_id)) first.set(q.survey_id, q.id)
  return first
}
