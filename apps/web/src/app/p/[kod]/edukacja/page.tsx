import { notFound } from "next/navigation"
import { getPatientByCode, getPatientPrograms } from "@/lib/actions/patient-portal"
import { MaterialsCard } from "@/components/patient/home/MaterialsCard"
import { METHOD, materialsOf } from "@/components/patient/home/materials"
import { PatientPage } from "@/components/patient/PatientPage"
import { LIST_CARD } from "@/components/patient/card"

export const metadata = { title: "Edukacja — Para Leczy" }

export default async function EdukacjaPage({ params }: { params: Promise<{ kod: string }> }) {
  const { kod } = await params
  const patient = await getPatientByCode(kod)
  if (!patient) notFound()

  const programs = await getPatientPrograms(patient.id)
  const current = materialsOf(programs.filter((p) => p.status === "active"))
  const seen = new Set(current.map((m) => m.id))
  const earlier = materialsOf(programs.filter((p) => p.status !== "active")).filter((m) => !seen.has(m.id))

  return (
    <PatientPage title="Edukacja" lead="Przewodniki do Twojej rehabilitacji.">
      <div className="space-y-8">
        {current.length > 0 && <Section title="Do Twojego programu"><MaterialsCard materials={current} /></Section>}
        {earlier.length > 0 && <Section title="Z poprzednich programów"><MaterialsCard materials={earlier} /></Section>}
        <Section title="Dla każdego"><MaterialsCard materials={[METHOD]} /></Section>
      </div>
    </PatientPage>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="mb-3 text-[20px] font-semibold text-gray-900">{title}</h2>
      <div className={LIST_CARD}>{children}</div>
    </section>
  )
}
