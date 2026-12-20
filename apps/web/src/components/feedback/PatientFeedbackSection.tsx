import { Suspense } from "react"
import { getPatientFeedback } from "@/lib/actions/feedback"
import { PatientFeedbackView } from "./PatientFeedbackView"

/**
 * Karta „Informacja zwrotna po sesjach” na profilu pacjenta. Sama pobiera dane i streamuje się
 * przez Suspense, więc nie spowalnia reszty profilu. Użycie: <PatientFeedbackSection patientId={id} />
 */
export function PatientFeedbackSection({ patientId }: { patientId: string }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5">
      <h2 className="font-semibold text-gray-900">Informacja zwrotna po sesjach</h2>
      <p className="text-xs text-gray-400 mt-0.5 mb-4">Trudność, zgłoszone ćwiczenia i komentarze pacjenta — ostatnie 90 dni</p>
      <Suspense fallback={<div className="h-40 rounded-lg bg-gray-50 animate-pulse" />}>
        <FeedbackData patientId={patientId} />
      </Suspense>
    </div>
  )
}

async function FeedbackData({ patientId }: { patientId: string }) {
  const data = await getPatientFeedback(patientId)
  if (!data) return <p className="text-sm text-gray-400">Nie udało się wczytać informacji zwrotnej.</p>
  return <PatientFeedbackView data={data} />
}
