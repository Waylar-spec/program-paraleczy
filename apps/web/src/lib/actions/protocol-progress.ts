"use server"

import { revalidatePath } from "next/cache"
import { getAuthUser } from "@/lib/supabase/server"
import { createServiceClient } from "@/lib/supabase/service"
import { loadProtocolProgress, type ProtocolProgress } from "@/lib/analytics/protocol-progress"
import { advancePhase, setPatientPhase } from "@/lib/actions/protocols"

export type PhaseNote = {
  id: string
  phase_id: string
  content: string
  created_at: string
  updated_at: string
}

const MAX_NOTE_LENGTH = 5000

/** Protokół pacjenta należący do zalogowanego klinicysty (albo null). */
async function ownedPatientProtocol(patientProtocolId: string) {
  const user = await getAuthUser()
  if (!user) return null
  const { data } = await createServiceClient()
    .from("patient_protocols")
    .select("id, patient_id, protocol_id, current_phase_id, status")
    .eq("id", patientProtocolId)
    .eq("practitioner_id", user.id)
    .single()
  return data ? { ...data, practitionerId: user.id } : null
}

/** Widok postępu protokołu pacjenta dla klinicysty: oś faz, statystyki, gotowość, notatki. */
export async function getPatientProtocolDetail(patientProtocolId: string): Promise<{
  patient: { id: string; first_name: string; last_name: string }
  progress: ProtocolProgress
  notes: PhaseNote[]
  notesAvailable: boolean
} | null> {
  const owned = await ownedPatientProtocol(patientProtocolId)
  if (!owned) return null
  const sb = createServiceClient()

  const [[progress], { data: patient }, notesRes] = await Promise.all([
    loadProtocolProgress([patientProtocolId]),
    sb.from("patients").select("id, first_name, last_name").eq("id", owned.patient_id).single(),
    sb.from("patient_protocol_phase_notes")
      .select("id, phase_id, content, created_at, updated_at")
      .eq("patient_protocol_id", patientProtocolId)
      .eq("practitioner_id", owned.practitionerId)
      .order("created_at", { ascending: false }),
  ])
  if (!progress || !patient) return null

  return {
    patient,
    progress,
    notes: (notesRes.data ?? []) as PhaseNote[],
    // Tabela notatek dochodzi migracją scripts/add-protocol-progress-tables.mjs
    notesAvailable: !notesRes.error,
  }
}

/**
 * Ręczne przesunięcie pacjenta o jedną fazę. „Następna” korzysta z istniejącego
 * advancePhase (na ostatniej fazie kończy protokół), „poprzednia” z setPatientPhase —
 * obie przypisują program ćwiczeń z szablonu fazy tak jak dotąd.
 */
export async function movePatientProtocolPhase(patientProtocolId: string, direction: "next" | "previous") {
  const owned = await ownedPatientProtocol(patientProtocolId)
  if (!owned) throw new Error("Brak dostępu do protokołu")

  if (direction === "next") {
    if (owned.status === "completed") throw new Error("Protokół jest już zakończony")
    await advancePhase(patientProtocolId, owned.patient_id)
  } else {
    const { data: phases } = await createServiceClient()
      .from("protocol_phases")
      .select("id, order")
      .eq("protocol_id", owned.protocol_id)
      .order("order", { ascending: true })
    const list = phases ?? []
    const idx = list.findIndex((p) => p.id === owned.current_phase_id)
    // Zakończony protokół: „wstecz” wraca do ostatniej fazy
    const target = owned.status === "completed" ? list[list.length - 1] : idx > 0 ? list[idx - 1] : null
    if (!target) throw new Error("To już pierwsza faza")
    await setPatientPhase(patientProtocolId, owned.patient_id, target.id)
  }

  revalidatePath(`/pacjenci/${owned.patient_id}/protokol/${patientProtocolId}`)
}

export async function addProtocolPhaseNote(patientProtocolId: string, phaseId: string, content: string) {
  const owned = await ownedPatientProtocol(patientProtocolId)
  if (!owned) throw new Error("Brak dostępu do protokołu")
  const text = content.trim()
  if (!text || text.length > MAX_NOTE_LENGTH) throw new Error("Nieprawidłowa treść notatki")

  const sb = createServiceClient()
  const { data: phase } = await sb
    .from("protocol_phases")
    .select("id")
    .eq("id", phaseId)
    .eq("protocol_id", owned.protocol_id)
    .single()
  if (!phase) throw new Error("Faza nie należy do tego protokołu")

  const { data, error } = await sb
    .from("patient_protocol_phase_notes")
    .insert({
      patient_protocol_id: patientProtocolId,
      phase_id: phaseId,
      practitioner_id: owned.practitionerId,
      content: text,
    })
    .select("id, phase_id, content, created_at, updated_at")
    .single()
  if (error) throw new Error(error.message)

  revalidatePath(`/pacjenci/${owned.patient_id}/protokol/${patientProtocolId}`)
  return data as PhaseNote
}

export async function updateProtocolPhaseNote(noteId: string, content: string) {
  const user = await getAuthUser()
  if (!user) throw new Error("Brak autoryzacji")
  const text = content.trim()
  if (!text || text.length > MAX_NOTE_LENGTH) throw new Error("Nieprawidłowa treść notatki")

  const { data, error } = await createServiceClient()
    .from("patient_protocol_phase_notes")
    .update({ content: text, updated_at: new Date().toISOString() })
    .eq("id", noteId)
    .eq("practitioner_id", user.id)
    .select("id, phase_id, content, created_at, updated_at")
    .single()
  if (error) throw new Error(error.message)
  return data as PhaseNote
}

export async function deleteProtocolPhaseNote(noteId: string) {
  const user = await getAuthUser()
  if (!user) throw new Error("Brak autoryzacji")

  const { error } = await createServiceClient()
    .from("patient_protocol_phase_notes")
    .delete()
    .eq("id", noteId)
    .eq("practitioner_id", user.id)
  if (error) throw new Error(error.message)
}
