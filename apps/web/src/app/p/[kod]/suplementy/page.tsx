import { notFound } from "next/navigation"
import { getPatientByCode } from "@/lib/actions/patient-portal"
import { getPatientSupplementsForPortal } from "@/lib/actions/supplements"
import { SupplementsPortalSection } from "@/components/supplements/SupplementsPortalSection"
import { PatientPage } from "@/components/patient/PatientPage"
import { patientSupplementsCart } from "@/lib/formeds"

export default async function SupplementsPage({ params }: { params: Promise<{ kod: string }> }) {
  const { kod } = await params
  const patient = await getPatientByCode(kod)
  if (!patient) notFound()

  const [supplements, cart] = await Promise.all([
    getPatientSupplementsForPortal(patient.id),
    patientSupplementsCart(patient.id),
  ])

  return (
    <PatientPage
      title="Suplementy"
      lead={supplements.length > 0 ? "Zalecone przez Twojego fizjoterapeutę." : "Nie masz przepisanych suplementów. Gdy fizjoterapeuta coś zaleci, zobaczysz to tutaj."}
    >
      {supplements.length > 0 ? <SupplementsPortalSection supplements={supplements} cart={cart} /> : null}
    </PatientPage>
  )
}
