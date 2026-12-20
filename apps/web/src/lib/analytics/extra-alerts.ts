import "server-only"
import { getFeedbackAlerts } from "@/lib/actions/feedback"
import { getReadyForNextPhase } from "@/lib/analytics/protocol-progress"
import { createClient } from "@/lib/supabase/server"
import type { PatientAlert } from "@/lib/analytics/alerts"

/**
 * Alerts from the feedback module (patient flags, "too hard", comments) and the
 * protocol module ("ready for the next phase"), mapped onto the dashboard's alert shape.
 * Each source fails soft: an error there must not break the "Dziś" page.
 */
export async function loadExtraAlerts(practitionerId: string): Promise<PatientAlert[]> {
  const [feedback, ready] = await Promise.all([
    getFeedbackAlerts().catch(() => []),
    getReadyForNextPhase(practitionerId).catch(() => []),
  ])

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

  if (ready.length > 0) {
    const supabase = await createClient()
    const { data } = await supabase
      .from("patients")
      .select("id, first_name, last_name")
      .in("id", [...new Set(ready.map((r) => r.patientId))])
    const names = new Map((data ?? []).map((p) => [p.id as string, `${p.first_name ?? ""} ${p.last_name ?? ""}`.trim()]))
    for (const r of ready) {
      out.push({
        id: `phase_ready:${r.patientProtocolId}`,
        type: "phase_ready",
        severity: "low",
        patientId: r.patientId,
        patientName: names.get(r.patientId) ?? "Pacjent",
        reason: r.isFinalPhase ? "Gotowy do zakończenia protokołu" : `Gotowy do fazy ${r.phaseIndex + 2} z ${r.totalPhases}`,
        detail: `${r.protocolName} · ${r.phaseName} · dzień ${r.day}/${r.plannedDays}`,
        href: `/pacjenci/${r.patientId}/protokol/${r.patientProtocolId}`,
        chatHref: `/komunikacja/${r.patientId}`,
      })
    }
  }
  return out
}
