import type { ComponentProps } from "react"
import type { getProgramForPrintByCode } from "@/lib/print/program"
import { getPhaseForTemplate, patientUrl } from "@/lib/print/phase"
import { PrintPage } from "./PrintPage"

type PrintProgram = NonNullable<Awaited<ReturnType<typeof getProgramForPrintByCode>>>["program"]

const byOrder = (a: { order: number }, b: { order: number }) => a.order - b.order

/** Wydruk programu przypisanego pacjentowi: ten sam dla terapeuty i dla pacjenta. */
export async function ProgramPrint({ program, practitioner }: {
  program: PrintProgram
  practitioner: ComponentProps<typeof PrintPage>["practitioner"]
}) {
  const phase = await getPhaseForTemplate(program.template_id)
  const patient = Array.isArray(program.patients) ? program.patients[0] : program.patients
  const content = [...(program.patient_program_content ?? [])].sort(byOrder).flatMap((pc) => {
    const ec = Array.isArray(pc.educational_content) ? pc.educational_content[0] : pc.educational_content
    return ec ? [ec] : []
  })

  return (
    <PrintPage
      title={program.name}
      phase={phase}
      sessionsPerWeek={program.sessions_per_week}
      qr={patient ? {
        url: patientUrl(patient.access_code),
        title: "Twoja aplikacja",
        text: `Filmy, odhaczanie i czat. Kod dostępu: ${patient.access_code}`,
      } : null}
      patientName={patient ? `${patient.first_name} ${patient.last_name}` : undefined}
      practitioner={practitioner}
      items={[...(program.patient_program_items ?? [])].sort(byOrder)}
      content={content}
      printedAt={new Date().toLocaleDateString("pl-PL", { timeZone: "Europe/Warsaw" })}
    />
  )
}
