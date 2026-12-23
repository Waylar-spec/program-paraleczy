import type { getPatientPrograms } from "@/lib/actions/patient-portal"

export type Material = { id: string; name: string; kind: string; url: string }

/** Dla każdego pacjenta: jak działa P-DTR i po co są ćwiczenia (źródło: apps/web/edukacja/teksty.mjs). */
export const METHOD: Material = {
  id: "jak-pracuje",
  name: "Jak pracuję — i dlaczego to działa",
  kind: "PDF, 3 min czytania",
  url: "https://xehgkblqiixwhnhjupuv.supabase.co/storage/v1/object/public/education/edukacja-telefon/jak-pracuje.pdf",
}

const KIND: Record<string, string> = { pdf: "PDF", video: "Film" }

/** PDF-y i linki z podanych programów; ten sam przewodnik tylko raz. */
export function materialsOf(programs: Awaited<ReturnType<typeof getPatientPrograms>>): Material[] {
  const out = new Map<string, Material>()
  for (const p of programs) {
    for (const pc of [...(p.patient_program_content ?? [])].sort((a, b) => a.order - b.order)) {
      const c = Array.isArray(pc.educational_content) ? pc.educational_content[0] : pc.educational_content
      const url = c?.file_url ?? c?.external_url
      if (!c || !url || out.has(c.id)) continue
      out.set(c.id, { id: c.id, name: c.name, url, kind: KIND[c.type] ?? "Link" })
    }
  }
  return [...out.values()]
}
