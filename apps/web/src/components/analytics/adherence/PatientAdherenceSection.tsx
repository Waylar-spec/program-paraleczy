import { cache, Suspense } from "react"
import { getPatientAdherenceStats } from "@/lib/analytics/adherence-data"
import { ProfileSection } from "@/components/patients/ProfileSection"
import { AdherencePanel } from "./AdherencePanel"
import { formatDaysAgo, formatPct, pctTextClass } from "./format"

// Podsumowanie i rozwinięta treść korzystają z tego samego zapytania.
const loadStats = cache(getPatientAdherenceStats)

/**
 * Sekcja „Współpraca z programem” na profilu pacjenta (panel klinicysty).
 * Sama pobiera dane i streamuje się niezależnie od reszty strony.
 */
export function PatientAdherenceSection({ patientId }: { patientId: string }) {
  return (
    <ProfileSection title="Współpraca z programem" summary={<AdherenceSummary patientId={patientId} />}>
      <Suspense fallback={<AdherenceSkeleton />}>
        <AdherenceContent patientId={patientId} />
      </Suspense>
    </ProfileSection>
  )
}

async function AdherenceSummary({ patientId }: { patientId: string }) {
  const report = (await loadStats(patientId))?.all
  if (!report?.hasActivity) return "Brak zapisanych ćwiczeń"
  const last = `ostatnie ćwiczenia: ${formatDaysAgo(report.daysInactive)}`
  if (report.last7.pct === null) return `Bez planu w tym tygodniu, ${last}`
  return (
    <>
      <span className={`font-semibold ${pctTextClass(report.last7.pct)}`}>{formatPct(report.last7.pct)}</span> planu w 7 dni, {last}
    </>
  )
}

async function AdherenceContent({ patientId }: { patientId: string }) {
  const data = await loadStats(patientId)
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
