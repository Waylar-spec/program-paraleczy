"use server"

import { revalidatePath } from "next/cache"
import { createServiceClient } from "@/lib/supabase/service"
import { buildEasierMessage, EASIER_REASONS, loadPendingEasierRequests } from "@/lib/phase-requests"

/**
 * Pacjent prosi o łatwiejszy etap (ból, obrzęk, za trudno). Identyfikuje go kod dostępu,
 * tak jak w czacie. Faza NIE zmienia się sama — decyduje fizjoterapeuta.
 */
export async function requestEasierPhase(
  kod: string,
  patientProtocolId: string,
  input: { reason: string; pain: number; comment?: string },
): Promise<{ status: "sent" | "already" }> {
  const reason = EASIER_REASONS.find((r) => r === input.reason)
  const pain = Math.round(Number(input.pain))
  if (!reason || !Number.isFinite(pain) || pain < 0 || pain > 10) throw new Error("Nieprawidłowe dane")
  const comment = (input.comment ?? "").trim().slice(0, 1000)

  const sb = createServiceClient()
  const { data: patient } = await sb
    .from("patients")
    .select("id, practitioner_id")
    .eq("access_code", kod.toUpperCase())
    .is("archived_at", null)
    .maybeSingle()
  if (!patient?.practitioner_id) throw new Error("Nie znaleziono pacjenta")

  const { data: pp } = await sb
    .from("patient_protocols")
    .select("id, patient_id, status, custom_name, current_phase_id, rehabilitation_protocols(name)")
    .eq("id", patientProtocolId)
    .eq("patient_id", patient.id)
    .eq("status", "active")
    .maybeSingle()
  if (!pp) throw new Error("Nie znaleziono protokołu")

  const pending = await loadPendingEasierRequests([patient.id])
  if (pending.some((r) => r.patientProtocolId === pp.id)) return { status: "already" }

  const { data: phase } = pp.current_phase_id
    ? await sb.from("protocol_phases").select("name").eq("id", pp.current_phase_id).maybeSingle()
    : { data: null }
  const protocolName = (pp.custom_name as string | null) || (pp as unknown as { rehabilitation_protocols: { name: string } | null }).rehabilitation_protocols?.name || "Protokół"

  const { error } = await sb.from("messages").insert({
    practitioner_id: patient.practitioner_id,
    patient_id: patient.id,
    sender_type: "patient",
    content: buildEasierMessage({ protocolName, phaseName: phase?.name ?? "", reason, pain, comment }),
  })
  if (error) throw new Error(error.message)

  revalidatePath(`/p/${kod}`)
  revalidatePath(`/pacjenci/${patient.id}`)
  revalidatePath("/dzis")
  return { status: "sent" }
}
