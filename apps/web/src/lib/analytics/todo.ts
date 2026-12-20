import "server-only"
import { createClient } from "@/lib/supabase/server"
import { getPhaseTasks } from "@/lib/analytics/protocol-progress"
import type { TodoExpired, TodoPhase, TodoStale } from "@/components/dashboard/TodoPanel"

/** Dane zakładki „Do zrobienia”: przejścia faz, porzucone protokoły, programy po terminie z aktywnością. */
export async function loadTodo(practitionerId: string): Promise<{ phases: TodoPhase[]; stale: TodoStale[]; expired: TodoExpired[] }> {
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
  const ids = [...new Set([...tasks.due.map((t) => t.patientId), ...tasks.stale.map((t) => t.patientId), ...expiredRows.map((e) => e.patient_id as string)])]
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
