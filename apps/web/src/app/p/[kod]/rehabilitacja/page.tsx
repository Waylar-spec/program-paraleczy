import { notFound } from "next/navigation"
import { getPatientByCode, getPatientProtocolsForPortal } from "@/lib/actions/patient-portal"
import { ProtocolJourney } from "@/components/patient/ProtocolJourney"
import { PatientPage } from "@/components/patient/PatientPage"

export const metadata = { title: "Moja rehabilitacja — Para Leczy" }

// Pełne szczegóły protokołów pacjenta: opis fazy, kryteria przejścia, zasady, cała droga
// i prośba o łatwiejszy etap. Ekran startowy pokazuje tylko krótkie podsumowanie.
export default async function RehabilitacjaPage({
  params,
  searchParams,
}: {
  params: Promise<{ kod: string }>
  searchParams: Promise<{ prosba?: string }>
}) {
  const { kod } = await params
  const { prosba } = await searchParams
  const patient = await getPatientByCode(kod)
  if (!patient) notFound()
  const protocols = await getPatientProtocolsForPortal(patient.id)

  return (
    <PatientPage title="Moja rehabilitacja" lead={protocols.length > 0 ? undefined : "Nie masz jeszcze przypisanego protokołu."}>
      <ProtocolJourney protocols={protocols} kod={kod} openRequestId={prosba ?? null} />
    </PatientPage>
  )
}
