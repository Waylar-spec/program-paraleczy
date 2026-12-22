import { notFound } from "next/navigation"
import Link from "next/link"
import { getPatientByCode } from "@/lib/actions/patient-portal"
import { PatientPage } from "@/components/patient/PatientPage"
import { LIST_CARD } from "@/components/patient/card"
import { getPatientSurveysForPortal } from "@/lib/actions/surveys"

const SCHEDULE_LABELS: Record<string, string> = {
  on_start: "Na początku programu",
  on_end: "Na końcu programu",
  weekly: "Co tydzień",
  custom: "Indywidualnie",
}

export default async function PatientSurveysPage({
  params,
}: {
  params: Promise<{ kod: string }>
}) {
  const { kod } = await params
  const patient = await getPatientByCode(kod)
  if (!patient) notFound()

  const assignments = await getPatientSurveysForPortal(patient.id)

  return (
    <PatientPage
      title="Kwestionariusze"
      lead={assignments.length > 0
        ? "Odpowiedzi pokazują fizjoterapeucie, jak zmienia się Twój stan."
        : "Nie masz teraz nic do wypełnienia. Gdy fizjoterapeuta przypisze kwestionariusz, zobaczysz go tutaj."}
    >
      {assignments.length > 0 && (
        <ul className={LIST_CARD}>
          {assignments.map((assignment) => {
            const lastFilled = assignment.last_response_at
              ? new Date(assignment.last_response_at).toLocaleDateString("pl-PL", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })
              : null

            return (
              <li key={assignment.id}>
                <Link href={`/p/${kod}/kwestionariusze/${assignment.id}`} prefetch={false} className="group flex items-center gap-4 py-4">
                  <span className="min-w-0 flex-1">
                    <span className="block text-[17px] font-medium leading-[23px] text-gray-900 group-hover:text-navy-600">{assignment.surveys.name}</span>
                    <span className="mt-0.5 block text-[15px] leading-[21px] text-gray-600">
                      {SCHEDULE_LABELS[assignment.schedule] ?? assignment.schedule}, {assignment.program_name}
                    </span>
                    <span className={`mt-0.5 block text-[15px] leading-[21px] ${assignment.due ? "font-medium text-amber-800" : "text-gray-600"}`}>
                      {assignment.due
                        ? `Do wypełnienia${lastFilled ? `, ostatnio ${lastFilled}` : ""}`
                        : lastFilled ? `Wypełniony ${lastFilled}` : "Możesz wypełnić w dowolnym momencie"}
                    </span>
                  </span>
                  <span className="shrink-0 text-[16px] font-semibold text-navy-600">Wypełnij</span>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </PatientPage>
  )
}
