import "server-only"
import { getFeedbackAlerts } from "@/lib/actions/feedback"
import type { PatientAlert } from "@/lib/analytics/alerts"

/**
 * Alerts from the feedback module (patient flags, "too hard", comments), mapped onto the
 * dashboard's alert shape. Phase transitions live in the "Do zrobienia" panel instead.
 * Fails soft: an error there must not break the "Dziś" page.
 */
export async function loadExtraAlerts(practitionerId: string): Promise<PatientAlert[]> {
  void practitionerId
  const feedback = await getFeedbackAlerts().catch(() => [])

  const out: PatientAlert[] = feedback.map((f, i) => ({
    id: `patient_feedback:${f.patientId}:${f.type}:${f.exerciseId ?? i}`,
    type: "patient_feedback",
    severity: f.severity,
    patientId: f.patientId,
    patientName: f.patientName,
    reason: f.message,
    detail: f.exerciseName ?? undefined,
    href: `/pacjenci/${f.patientId}`,
    chatHref: `/komunikacja/${f.patientId}`,
    at: f.lastDate,
  }))

  return out
}
