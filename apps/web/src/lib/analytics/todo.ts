import "server-only"
import { createClient } from "@/lib/supabase/server"
import { getPhaseTasks } from "@/lib/analytics/protocol-progress"
import type { TodoEasier, TodoExpired, TodoPhase, TodoStale } from "@/components/dashboard/TodoPanel"
import { createServiceClient } from "@/lib/supabase/service"
import { EASIER_MARKER, loadPendingEasierRequests } from "@/lib/phase-requests"

/** Dane zakładki „Do zrobienia”: przejścia faz, porzucone protokoły, programy po terminie z aktywnością. */
export async function loadTodo(practitionerId: string): Promise<{ phases: TodoPhase[]; stale: TodoStale[]; expired: TodoExpired[]; easier: TodoEasier[] }> {
  const supabase = await createClient()
  const today = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Warsaw" })
  const [tasks, expiredRes] = await Promise.all([
    getPhaseTasks(practitionerId).catch(() => ({ due: [], stale: [] })),
    supabase
      .from("patient_programs")
      .select("id, name, end_date, patient_id, template_id")
      .eq("practitioner_id", practitionerId)
      .eq("status", "active")
      .lt("end_date", today)
      .order("end_date", { ascending: true })
      .limit(200),
  ])

  const expiredRows = expiredRes.data ?? []

  // Prośby pacjentów o łatwiejszy etap (wiadomość-znacznik z ostatnich 21 dni)
  const easierRows: { req: Awaited<ReturnType<typeof loadPendingEasierRequests>>[number]; prevPhaseName: string | null }[] = []
  try {
    const sb = createServiceClient()
    const since = new Date(Date.now() - 21 * 24 * 3600 * 1000).toISOString()
    const { data: reqMsgs } = await sb
      .from("messages")
      .select("patient_id")
      .eq("practitioner_id", practitionerId)
      .eq("sender_type", "patient")
      .like("content", `${EASIER_MARKER}%`)
      .gte("created_at", since)
    const reqPatients = [...new Set((reqMsgs ?? []).map((m) => m.patient_id as string))]
    const reqs = await loadPendingEasierRequests(reqPatients)
    if (reqs.length) {
      const { data: pps } = await sb.from("patient_protocols").select("id, protocol_id, current_phase_id").in("id", reqs.map((r) => r.patientProtocolId))
      const { data: phs } = await sb.from("protocol_phases").select("id, protocol_id, order, name").in("protocol_id", [...new Set((pps ?? []).map((p) => p.protocol_id as string))])
      for (const req of reqs) {
        const pp = (pps ?? []).find((p) => p.id === req.patientProtocolId)
        const list = (phs ?? []).filter((ph) => ph.protocol_id === pp?.protocol_id).sort((a, b) => (a.order as number) - (b.order as number))
        const idx = list.findIndex((ph) => ph.id === pp?.current_phase_id)
        easierRows.push({ req, prevPhaseName: idx > 0 ? (list[idx - 1].name as string) : null })
      }
    }
  } catch { /* bez próśb */ }

  const ids = [...new Set([...tasks.due.map((t) => t.patientId), ...tasks.stale.map((t) => t.patientId), ...expiredRows.map((e) => e.patient_id as string), ...easierRows.map((e) => e.req.patientId)])]
  const names = new Map<string, string>()
  for (let i = 0; i < ids.length; i += 200) {
    const { data } = await supabase.from("patients").select("id, first_name, last_name").in("id", ids.slice(i, i + 200))
    for (const p of data ?? []) names.set(p.id as string, `${p.first_name ?? ""} ${p.last_name ?? ""}`.trim())
  }
  const nameOf = (id: string) => names.get(id) || "Pacjent"

  return {
    phases: tasks.due.map((t) => ({
      patientProtocolId: t.patientProtocolId,
      patientId: t.patientId,
      patientName: nameOf(t.patientId),
      protocolName: t.protocolName,
      phaseName: t.phaseName,
      nextPhaseName: t.nextPhaseName,
      phaseIndex: t.phaseIndex,
      totalPhases: t.totalPhases,
      day: t.day,
      plannedDays: t.plannedDays,
      reason: t.reason,
      adherence7: t.adherence7,
      painAvg7: t.painAvg7,
    })),
    easier: easierRows.map(({ req, prevPhaseName }) => ({
      messageId: req.messageId,
      patientProtocolId: req.patientProtocolId,
      patientId: req.patientId,
      patientName: nameOf(req.patientId),
      protocolName: req.protocolName,
      phaseName: req.phaseName,
      prevPhaseName,
      reason: req.reason,
      pain: req.pain,
      comment: req.comment,
      createdAt: req.createdAt,
    })),
    stale: tasks.stale.map((s) => ({ patientProtocolId: s.patientProtocolId, patientId: s.patientId, patientName: nameOf(s.patientId), protocolName: s.protocolName })),
    expired: expiredRows.map((e) => ({
      programId: e.id as string,
      patientId: e.patient_id as string,
      patientName: nameOf(e.patient_id as string),
      name: e.name as string,
      endDate: e.end_date as string,
    })),
  }
}
