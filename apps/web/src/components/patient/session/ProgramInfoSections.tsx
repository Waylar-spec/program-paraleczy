"use client"

import { MaterialsCard } from "../home/MaterialsCard"
import { LIST_CARD } from "../card"
import { SectionTitle } from "./primitives"
import { contentOf, type ContentItem } from "./model"

/** Okolice ciała, nad którymi pracuje program. */
export function AreaChips({ areas }: { areas: string[] }) {
  if (areas.length === 0) return null
  return (
    <section className="mt-10">
      <SectionTitle>Nad czym pracujesz</SectionTitle>
      <p className="mt-2 text-[16px] leading-[25px] text-gray-700">{areas.join(", ")}</p>
    </section>
  )
}

/** Przewodniki PDF i linki dołączone do programu. */
export function MaterialsSection({ content }: { content?: ContentItem[] }) {
  const rows = (content ?? [])
    .slice()
    .sort((a, b) => a.order - b.order)
    .flatMap((pc) => {
      const c = contentOf(pc)
      const url = c?.file_url ?? c?.external_url
      return c && url ? [{ id: pc.id, name: c.name, url, kind: c.type === "pdf" ? "PDF" : c.type === "link" ? "Link" : "Film" }] : []
    })
  if (rows.length === 0) return null
  return (
    <section className="mt-10">
      <SectionTitle>Do poczytania</SectionTitle>
      <div className={`mt-3 ${LIST_CARD}`}><MaterialsCard materials={rows} /></div>
    </section>
  )
}
