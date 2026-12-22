import { cache, Suspense } from "react"
import { Activity } from "lucide-react"
import { getPatientOutcomes } from "@/lib/analytics/outcomes-data"
import { ProfileSection } from "@/components/patients/ProfileSection"
import { PainTrendChart } from "./PainTrendChart"
import { PainKpis } from "./PainKpis"
import { QuestionnaireOutcomes } from "./QuestionnaireOutcomes"

// Podsumowanie i rozwinięta treść korzystają z tego samego zapytania.
const loadOutcomes = cache(getPatientOutcomes)
const num = (n: number) => n.toLocaleString("pl-PL", { maximumFractionDigits: 1 })

/**
 * Sekcja „Miary wyników” w profilu pacjenta (Server Component):
 * trend bólu z KPI i MCID, wyniki kwestionariuszy w czasie, krótkie podsumowanie.
 */
export async function OutcomesSection({ patientId }: { patientId: string }) {
  const data = await loadOutcomes(patientId)
  if (!data) return null
  const { pain, instruments, markers, summary } = data

  const vas = instruments
    .filter((o) => o.instrument.key === "vas")
    .flatMap((o) => o.points.map((p) => ({ date: p.date, score: p.score })))
  const nothing = pain.status === "empty" && instruments.length === 0

  return (
    <div className="space-y-5">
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
            <div className="space-y-0.5 text-sm text-gray-700">
              {summary.map((s, i) => (
                <p key={i}>{s}</p>
              ))}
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
    <div className="space-y-4 animate-pulse">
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
    <ProfileSection title="Miary wyników" summary={<OutcomesSummary patientId={patientId} />}>
      <Suspense fallback={<OutcomesSectionSkeleton />}>
        <OutcomesSection patientId={patientId} />
      </Suspense>
    </ProfileSection>
  )
}

async function OutcomesSummary({ patientId }: { patientId: string }) {
  const data = await loadOutcomes(patientId)
  if (!data) return "Brak danych"
  const { pain, instruments } = data
  const parts: string[] = []
  if (pain.current) {
    const before = pain.status !== "single" && pain.baseline ? `, na początku ${num(pain.baseline.mean)}` : ""
    parts.push(`Ból ${num(pain.current.mean)}/10${before}`)
  }
  if (instruments.length > 0) parts.push(`wyniki: ${instruments.map((i) => (i.instrument.key === "generic" ? i.surveyName : i.instrument.label)).join(", ")}`)
  if (parts.length === 0) return "Brak ocen bólu i wyników kwestionariuszy"
  const text = parts.join("; ")
  return text.charAt(0).toUpperCase() + text.slice(1)
}
