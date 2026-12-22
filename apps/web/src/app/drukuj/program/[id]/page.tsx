import { cache } from "react"
import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { getPatientProgramForPrint } from "@/lib/actions/patient-programs"
import { getPractitionerProfile } from "@/lib/actions/practitioner"
import { getPhaseForTemplate, patientUrl } from "@/lib/print/phase"
import { PrintBar } from "@/components/print/PrintBar"
import { PrintPage } from "@/components/print/PrintPage"

const load = cache(getPatientProgramForPrint)

/** Tytuł strony to też proponowana nazwa zapisywanego PDF-a. */
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const program = await load((await params).id)
  return { title: program?.name ?? "Program ćwiczeń" }
}

export default async function DrukujProgramPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const [program, practitioner] = await Promise.all([load(id), getPractitionerProfile()])
  if (!program) notFound()
  const phase = await getPhaseForTemplate(program.template_id)

  const patient = Array.isArray(program.patients) ? program.patients[0] : program.patients
  const patientName = patient ? `${patient.first_name} ${patient.last_name}` : undefined

  const items = [...(program.patient_program_items ?? [])].sort(
    (a: { order: number }, b: { order: number }) => a.order - b.order
  )

  const content = (program.patient_program_content ?? [])
    .sort((a: { order: number }, b: { order: number }) => a.order - b.order)
    .map((pc: { educational_content: unknown }) => {
      const ec = Array.isArray(pc.educational_content) ? pc.educational_content[0] : pc.educational_content
      return ec
    })
    .filter(Boolean) as { id: string; name: string; type: string; file_url: string | null; external_url: string | null }[]

  return (
    <>
      <PrintBar />
      <PrintPage
        title={program.name}
        phase={phase}
        sessionsPerWeek={program.sessions_per_week}
        qr={patient ? {
          url: patientUrl(patient.access_code),
          title: "Twoja aplikacja",
          text: `Filmy, odhaczanie i czat. Kod dostępu: ${patient.access_code}`,
        } : null}
        patientName={patientName}
        practitioner={practitioner}
        items={items as Parameters<typeof PrintPage>[0]["items"]}
        content={content}
        printedAt={new Date().toLocaleDateString("pl-PL")}
      />
    </>
  )
}
