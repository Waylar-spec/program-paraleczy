import { cache } from "react"
import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { getTemplate } from "@/lib/actions/templates"
import { getPractitionerProfile } from "@/lib/actions/practitioner"
import { getPhaseForTemplate, sharedSetUrl } from "@/lib/print/phase"
import { PrintBar } from "@/components/print/PrintBar"
import { PrintPage } from "@/components/print/PrintPage"

const load = cache(getTemplate)

/** Tytuł strony to też proponowana nazwa zapisywanego PDF-a. */
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const template = await load((await params).id)
  return { title: template?.name ?? "Program ćwiczeń" }
}

export default async function DrukujSzablonPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const [template, practitioner, phase] = await Promise.all([load(id), getPractitionerProfile(), getPhaseForTemplate(id)])
  if (!template) notFound()

  const items = [...(template.program_template_items ?? [])].sort(
    (a: { order: number }, b: { order: number }) => a.order - b.order
  )
  const content = (template.program_template_content ?? []).flatMap((c: { educational_content: unknown }) => {
    const ec = (Array.isArray(c.educational_content) ? c.educational_content[0] : c.educational_content) as { id: string; name: string } | null
    return ec ? [ec] : []
  })

  return (
    <>
      <PrintBar />
      <PrintPage
        title={template.name}
        intro={template.description}
        phase={phase}
        practitioner={practitioner}
        items={items}
        content={content}
        sessionsPerWeek={template.sessions_per_week}
        qr={{ url: sharedSetUrl(id), title: "Filmy do ćwiczeń", text: "Skieruj na kod aparat w telefonie i ćwicz razem z filmem." }}
        printedAt={new Date().toLocaleDateString("pl-PL")}
      />
    </>
  )
}
