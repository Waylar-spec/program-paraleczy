import { createServiceClient } from "@/lib/supabase/service"

/**
 * Nazwy ćwiczeń po id. RLS pokazuje terapeucie tylko jego własne ćwiczenia, więc
 * `exercises(name)` z jego sesji daje null dla ćwiczeń z biblioteki ogólnej.
 * Podawaj tylko id z wierszy, do których użytkownik ma już dostęp.
 */
export async function loadExerciseNames(ids: (string | null | undefined)[]): Promise<Map<string, string>> {
  const unique = [...new Set(ids.filter((id): id is string => !!id))]
  if (!unique.length) return new Map()
  const { data } = await createServiceClient().from("exercises").select("id, name").in("id", unique)
  return new Map((data ?? []).map((e) => [e.id as string, e.name as string]))
}
