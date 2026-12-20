"use server"

import { createServiceClient } from "@/lib/supabase/service"

/**
 * Czat po stronie pacjenta. Pacjent nie ma konta — identyfikuje go 8-znakowy kod dostępu.
 * Akcje przyjmują KOD, nie id pacjenta: akcje serwerowe są publicznymi endpointami,
 * więc wcześniej każdy, kto znał id, mógł czytać i pisać cudze wiadomości.
 */

const COLS = "id, sender_type, content, read_at, created_at, edited_at, deleted_at"
const MAX_MESSAGE_LENGTH = 5000

async function patientByCode(kod: string) {
  const supabase = createServiceClient()
  const { data } = await supabase
    .from("patients")
    .select("id, practitioner_id")
    .eq("access_code", kod.toUpperCase())
    .is("archived_at", null)
    .maybeSingle()
  return data
}

export async function getPatientMessages(kod: string) {
  const patient = await patientByCode(kod)
  if (!patient) return []

  const { data } = await createServiceClient()
    .from("messages")
    .select(COLS)
    .eq("patient_id", patient.id)
    .order("created_at", { ascending: true })

  return data ?? []
}

export async function sendPatientMessage(kod: string, content: string) {
  if (!content.trim() || content.length > MAX_MESSAGE_LENGTH) throw new Error("Nieprawidłowa treść")
  const patient = await patientByCode(kod)
  if (!patient?.practitioner_id) throw new Error("Nie znaleziono fizjoterapeuty")

  const { data, error } = await createServiceClient()
    .from("messages")
    .insert({
      practitioner_id: patient.practitioner_id,
      patient_id: patient.id,
      sender_type: "patient",
      content: content.trim(),
    })
    .select(COLS)
    .single()

  if (error) throw new Error(error.message)
  return data
}

/** Dymek czatu pacjenta: ile odpowiedzi fizjoterapeuty jeszcze nie widział. */
export async function getPatientUnread(kod: string): Promise<number> {
  const patient = await patientByCode(kod)
  if (!patient) return 0
  const { count } = await createServiceClient()
    .from("messages")
    .select("id", { count: "exact", head: true })
    .eq("patient_id", patient.id)
    .eq("sender_type", "practitioner")
    .is("read_at", null)
    .is("deleted_at", null)
  return count ?? 0
}

/** Pacjent otworzył rozmowę — odpowiedzi fizjoterapeuty są przeczytane („Wyświetlono” u terapeuty). */
export async function markPatientMessagesRead(kod: string): Promise<void> {
  const patient = await patientByCode(kod)
  if (!patient) return
  await createServiceClient()
    .from("messages")
    .update({ read_at: new Date().toISOString() })
    .eq("patient_id", patient.id)
    .eq("sender_type", "practitioner")
    .is("read_at", null)
}
