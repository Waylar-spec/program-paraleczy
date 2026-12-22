import { cache, Suspense } from "react"
import { getPatientFeedback } from "@/lib/actions/feedback"
import { plural } from "@/components/analytics/adherence/format"
import { ProfileSection } from "@/components/patients/ProfileSection"
import { PatientFeedbackView } from "./PatientFeedbackView"

// Podsumowanie i rozwinięta treść korzystają z tego samego zapytania.
const loadFeedback = cache((patientId: string) => getPatientFeedback(patientId))

/**
 * Karta „Informacja zwrotna po sesjach” na profilu pacjenta. Sama pobiera dane i streamuje się
 * przez Suspense, więc nie spowalnia reszty profilu. Użycie: <PatientFeedbackSection patientId={id} />
 */
export function PatientFeedbackSection({ patientId }: { patientId: string }) {
  return (
    <ProfileSection title="Informacja zwrotna po sesjach" summary={<FeedbackSummary patientId={patientId} />}>
      <Suspense fallback={<div className="h-40 rounded-lg bg-gray-50 animate-pulse" />}>
        <FeedbackData patientId={patientId} />
      </Suspense>
    </ProfileSection>
  )
}

async function FeedbackSummary({ patientId }: { patientId: string }) {
  const data = await loadFeedback(patientId)
  if (!data) return "Brak danych"
  const { sessions, flaggedExercises, comments, alerts } = data
  const parts = [
    flaggedExercises.length > 0 && `${flaggedExercises.length} ${plural(flaggedExercises.length, "zgłoszone ćwiczenie", "zgłoszone ćwiczenia", "zgłoszonych ćwiczeń")}`,
    comments.length > 0 && `${comments.length} ${plural(comments.length, "komentarz", "komentarze", "komentarzy")}`,
    sessions.length > 0 && `${sessions.length} ${plural(sessions.length, "oceniona sesja", "ocenione sesje", "ocenionych sesji")}`,
  ].filter(Boolean)
  if (parts.length === 0) return "Brak z ostatnich 90 dni"
  const urgent = alerts.some((a) => a.severity === "high")
  return (
    <>
      {urgent && <span className="font-semibold text-red-700">Do sprawdzenia: </span>}
      {parts.join(", ")}
    </>
  )
}

async function FeedbackData({ patientId }: { patientId: string }) {
  const data = await loadFeedback(patientId)
  if (!data) return <p className="text-sm text-gray-400">Nie udało się wczytać informacji zwrotnej.</p>
  return <PatientFeedbackView data={data} />
}
