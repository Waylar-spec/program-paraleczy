import { notFound } from "next/navigation"
import { getPatientByCode, getPatientPrograms } from "@/lib/actions/patient-portal"
import { MaterialsCard } from "@/components/patient/home/MaterialsCard"
import { METHOD, materialsOf } from "@/components/patient/home/materials"
import { HOME } from "@/components/patient/home/format"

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
    <div className="min-h-screen" style={{ background: HOME.bg }}>
      <div className="mx-auto max-w-2xl px-4 pb-8 pt-6 lg:pt-8">
        <h1 className="text-[26px] font-semibold tracking-[-0.02em] text-white">Edukacja</h1>
        {current.length > 0 && (
          <Section title="Do Twojego programu"><MaterialsCard materials={current} /></Section>
        )}
        {earlier.length > 0 && (
          <Section title="Z poprzednich programów"><MaterialsCard materials={earlier} /></Section>
        )}
        <Section title="Dla każdego"><MaterialsCard materials={[METHOD]} /></Section>
      </div>
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-7">
      <h2 className="mb-3 px-1 text-[17px] font-semibold tracking-[-0.02em] text-white">{title}</h2>
      {children}
    </section>
  )
}
