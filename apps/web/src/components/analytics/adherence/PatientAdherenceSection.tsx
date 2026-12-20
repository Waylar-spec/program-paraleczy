import { Suspense } from "react"
import { getPatientAdherenceStats } from "@/lib/analytics/adherence-data"
import { AdherencePanel } from "./AdherencePanel"

/**
 * Sekcja „Współpraca z programem” na profilu pacjenta (panel klinicysty).
 * Sama pobiera dane i streamuje się niezależnie od reszty strony.
 */
export function PatientAdherenceSection({ patientId }: { patientId: string }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5">
      <h2 className="font-semibold text-gray-900 mb-4">Współpraca z programem</h2>
      <Suspense fallback={<AdherenceSkeleton />}>
        <AdherenceContent patientId={patientId} />
      </Suspense>
    </div>
  )
}

async function AdherenceContent({ patientId }: { patientId: string }) {
  const data = await getPatientAdherenceStats(patientId)
  if (!data) return <p className="text-sm text-gray-400 text-center py-6">Nie udało się wczytać statystyk</p>
  return <AdherencePanel data={data} />
}

function AdherenceSkeleton() {
  return (
    <div className="space-y-5 animate-pulse" aria-busy="true" aria-label="Wczytywanie statystyk">
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3">
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className="h-[84px] bg-gray-50 rounded-lg" />
        ))}
      </div>
      <div className="grid md:grid-cols-[auto_minmax(0,1fr)] gap-6">
        <div className="h-[150px] w-[230px] bg-gray-50 rounded-lg" />
        <div className="h-[150px] bg-gray-50 rounded-lg" />
      </div>
      <div className="h-[160px] bg-gray-50 rounded-lg" />
    </div>
  )
}
