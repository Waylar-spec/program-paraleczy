import { notFound } from "next/navigation"
import Link from "next/link"
import { ChevronLeft } from "lucide-react"
import { getPatientByCode, getPatientProtocolsForPortal } from "@/lib/actions/patient-portal"
import { ProtocolJourney } from "@/components/patient/ProtocolJourney"
import { HOME } from "@/components/patient/home/format"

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
    <div className="min-h-screen" style={{ background: HOME.bg }}>
      <div className="mx-auto max-w-2xl space-y-4 px-4 pb-8 pt-5 lg:pt-8">
        <Link href={`/p/${kod}`} prefetch={false} className="inline-flex items-center gap-1 text-[13px] font-medium" style={{ color: HOME.text2 }}>
          <ChevronLeft size={16} /> Start
        </Link>
        <h1 className="text-[22px] font-semibold tracking-[-0.02em] text-white">Moja rehabilitacja</h1>
        {protocols.length > 0 ? (
          <ProtocolJourney protocols={protocols} kod={kod} openRequestId={prosba ?? null} />
        ) : (
          <p className="text-sm" style={{ color: HOME.text2 }}>Nie masz jeszcze przypisanego protokołu.</p>
        )}
      </div>
    </div>
  )
}
