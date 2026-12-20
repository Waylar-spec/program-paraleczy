import { Suspense } from "react"
import { Activity, Sparkles } from "lucide-react"
import { getPatientOutcomes } from "@/lib/analytics/outcomes-data"
import { PainTrendChart } from "./PainTrendChart"
import { PainKpis } from "./PainKpis"
import { QuestionnaireOutcomes } from "./QuestionnaireOutcomes"

/**
 * Sekcja „Miary wyników” w profilu pacjenta (Server Component):
 * trend bólu z KPI i MCID, wyniki kwestionariuszy w czasie, krótkie podsumowanie.
 */
export async function OutcomesSection({ patientId }: { patientId: string }) {
  const data = await getPatientOutcomes(patientId)
  if (!data) return null
  const { pain, instruments, markers, summary } = data

  const vas = instruments
    .filter((o) => o.instrument.key === "vas")
    .flatMap((o) => o.points.map((p) => ({ date: p.date, score: p.score })))
  const nothing = pain.status === "empty" && instruments.length === 0

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-5">
      <div>
        <h2 className="font-semibold text-gray-900">Miary wyników</h2>
        <p className="text-xs text-gray-400 mt-0.5">Ból po sesjach (0–10) i wyniki kwestionariuszy w czasie</p>
      </div>

      {nothing ? (
        <div className="text-center py-8 text-gray-400">
          <Activity size={24} className="mx-auto mb-2 text-gray-300" aria-hidden />
          <p className="text-sm">Brak danych o wynikach</p>
          <p className="text-xs mt-1">
            Pojawią się, gdy pacjent oceni ból po sesji ćwiczeń albo wypełni przypisany kwestionariusz
          </p>
        </div>
      ) : (
        <>
          {summary.length > 0 && (
            <div className="flex gap-2.5 rounded-lg bg-navy-50/60 border border-navy-100 px-3.5 py-2.5">
              <Sparkles size={15} className="text-navy-600 mt-0.5 shrink-0" aria-hidden />
              <div className="space-y-0.5 text-sm text-gray-700">
                {summary.map((s, i) => (
                  <p key={i}>{s}</p>
                ))}
              </div>
            </div>
          )}

          <section className="space-y-3" aria-label="Ból w czasie">
            <h3 className="text-sm font-medium text-gray-900">Ból w czasie</h3>
            <PainKpis pain={pain} />
            <PainTrendChart
              days={pain.days}
              vas={vas}
              markers={markers}
              spikes={pain.spikes}
              baseline={pain.status === "single" ? null : pain.baseline}
              current={pain.status === "single" ? null : pain.current}
            />
          </section>

          <section className="space-y-3" aria-label="Kwestionariusze">
            <h3 className="text-sm font-medium text-gray-900">Kwestionariusze (PROMs)</h3>
            <QuestionnaireOutcomes instruments={instruments} />
          </section>
        </>
      )}
    </div>
  )
}

/** Szkielet na czas ładowania (do użycia w <Suspense>). */
export function OutcomesSectionSkeleton() {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-4 animate-pulse">
      <div className="h-4 w-32 bg-gray-100 rounded" />
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-16 bg-gray-50 rounded-lg" />
        ))}
      </div>
      <div className="h-56 bg-gray-50 rounded-lg" />
    </div>
  )
}

/** Sekcja z własnym <Suspense> — reszta profilu renderuje się bez czekania na analizę. */
export function OutcomesPanel({ patientId }: { patientId: string }) {
  return (
    <Suspense fallback={<OutcomesSectionSkeleton />}>
      <OutcomesSection patientId={patientId} />
    </Suspense>
  )
}
