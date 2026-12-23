import { cache } from "react"
import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { UUID_RE } from "@/lib/analytics/csv-response"
import { getProgramForPrintByCode } from "@/lib/print/program"
import { PrintBar } from "@/components/print/PrintBar"
import { ProgramPrint } from "@/components/print/ProgramPrint"

type Props = { params: Promise<{ kod: string; programId: string }> }

const load = cache(async (kod: string, programId: string) =>
  UUID_RE.test(programId) ? getProgramForPrintByCode(kod, programId) : null,
)

/** Tytuł strony to też proponowana nazwa zapisywanego PDF-a. */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { kod, programId } = await params
  return { title: (await load(kod, programId))?.program.name ?? "Program ćwiczeń" }
}

/** Wydruk programu dla pacjenta — tylko jego własne programy.
 * Adres jest celowo poza /p: z ikony na ekranie głównym iPhone otwiera go w oknie Safari, gdzie działa drukowanie. */
export default async function PatientPrintPage({ params }: Props) {
  const { kod, programId } = await params
  const data = await load(kod, programId)
  if (!data) notFound()

  return (
    <>
      <PrintBar />
      <ProgramPrint {...data} />
    </>
  )
}
