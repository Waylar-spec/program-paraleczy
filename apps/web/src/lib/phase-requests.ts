import "server-only"
import { createServiceClient } from "@/lib/supabase/service"

// Prośba pacjenta o łatwiejszy etap. Zapisywana jako wiadomość pacjenta w czacie
// (fizjoterapeuta widzi ją w rozmowie), z pierwszą linią-znacznikiem i polami do odczytu.
// Prośba jest „oczekująca”, dopóki fizjoterapeuta nie odpisze pacjentowi w czacie
// nie zmieni fazy tego protokołu albo nie odhaczy jej jako załatwionej (dopisek w wiadomości).

export const EASIER_MARKER = "🔻 Prośba o łatwiejszy etap"
/** Ostatnia linia wiadomości po odhaczeniu; widać ją też w czacie. */
export const EASIER_DONE_LINE = "\nStatus: załatwione"
export const EASIER_REASONS = [
  "Ból w trakcie lub po ćwiczeniach",
  "Obrzęk albo sztywność",
  "Ćwiczenia są za trudne",
  "Zmęczenie / brak sił",
] as const

export type EasierRequest = {
  messageId: string
  patientId: string
  patientProtocolId: string
  protocolName: string
  phaseName: string
  reason: string
  pain: number | null
  comment: string | null
  createdAt: string
}

export function buildEasierMessage(p: { protocolName: string; phaseName: string; reason: string; pain: number; comment?: string | null }) {
  return [
    EASIER_MARKER,
    `Protokół: ${p.protocolName}`,
    `Faza: ${p.phaseName}`,
    `Powód: ${p.reason}`,
    `Ból: ${p.pain}/10`,
    ...(p.comment?.trim() ? [`Komentarz: ${p.comment.trim()}`] : []),
  ].join("\n")
}

function field(lines: string[], name: string) {
  const l = lines.find((x) => x.startsWith(`${name}: `))
  return l ? l.slice(name.length + 2).trim() : null
}

/** Oczekujące prośby dla podanych pacjentów, najwyżej jedna (najnowsza) na protokół. */
export async function loadPendingEasierRequests(patientIds: string[]): Promise<EasierRequest[]> {
  if (patientIds.length === 0) return []
  const sb = createServiceClient()
  const since = new Date(Date.now() - 21 * 24 * 3600 * 1000).toISOString()

  const { data: msgs } = await sb
    .from("messages")
    .select("id, patient_id, sender_type, content, created_at")
    .in("patient_id", patientIds)
    .is("deleted_at", null)
    .gte("created_at", since)
    .order("created_at", { ascending: true })
  if (!msgs?.length) return []
  const requests = msgs.filter((m) => m.sender_type === "patient" && m.content.startsWith(EASIER_MARKER))
  if (!requests.length) return []

  const { data: pps } = await sb
    .from("patient_protocols")
    .select("id, patient_id, custom_name, status, current_phase_id, rehabilitation_protocols(name)")
    .in("patient_id", [...new Set(requests.map((r) => r.patient_id as string))])
    .eq("status", "active")
  const ppList = (pps ?? []) as unknown as {
    id: string; patient_id: string; custom_name: string | null; current_phase_id: string | null
    rehabilitation_protocols: { name: string } | null
  }[]
  if (!ppList.length) return []

  const { data: events } = await sb
    .from("patient_protocol_phase_events")
    .select("patient_protocol_id, occurred_at")
    .in("patient_protocol_id", ppList.map((p) => p.id))
    .gte("occurred_at", since)

  const out = new Map<string, EasierRequest>()
  for (const r of requests) {
    const lines = r.content.split("\n")
    const protocolName = field(lines, "Protokół") ?? ""
    const pp = ppList.find(
      (p) => p.patient_id === r.patient_id && (p.custom_name === protocolName || p.rehabilitation_protocols?.name === protocolName),
    )
    if (!pp) continue
    const created = new Date(r.created_at as string).getTime()
    const answered = msgs.some(
      (m) => m.patient_id === r.patient_id && m.sender_type === "practitioner" && new Date(m.created_at as string).getTime() > created,
    )
    const moved = (events ?? []).some(
      (e) => e.patient_protocol_id === pp.id && new Date(e.occurred_at as string).getTime() > created,
    )
    if (answered || moved || r.content.endsWith(EASIER_DONE_LINE)) {
      out.delete(pp.id)
      continue
    }
    const painRaw = field(lines, "Ból")
    out.set(pp.id, {
      messageId: r.id as string,
      patientId: r.patient_id as string,
      patientProtocolId: pp.id,
      protocolName,
      phaseName: field(lines, "Faza") ?? "",
      reason: field(lines, "Powód") ?? "",
      pain: painRaw ? Number.parseInt(painRaw, 10) : null,
      comment: field(lines, "Komentarz"),
      createdAt: r.created_at as string,
    })
  }
  return [...out.values()]
}
