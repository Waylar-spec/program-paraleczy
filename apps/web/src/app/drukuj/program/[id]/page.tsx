import { cache } from "react"
import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { getPatientProgramForPrint } from "@/lib/actions/patient-programs"
import { getPractitionerProfile } from "@/lib/actions/practitioner"
import { PrintBar } from "@/components/print/PrintBar"
import { ProgramPrint } from "@/components/print/ProgramPrint"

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

  return (
    <>
      <PrintBar />
      <ProgramPrint program={program} practitioner={practitioner} />
    </>
  )
}
