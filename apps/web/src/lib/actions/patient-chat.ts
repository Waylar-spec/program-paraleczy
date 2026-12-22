"use server"

import { createServiceClient } from "@/lib/supabase/service"
import { ASIA_LIKE, isTherapistId, readTherapist, withTherapistTag, type TherapistId } from "@/lib/therapist"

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

export async function getPatientMessages(kod: string, who: TherapistId) {
  const patient = await patientByCode(kod)
  if (!patient) return []

  const { data } = await createServiceClient()
    .from("messages")
    .select(COLS)
    .eq("patient_id", patient.id)
    .order("created_at", { ascending: true })

  return (data ?? []).map(readTherapist).filter((m) => m.therapist === who)
}

export async function sendPatientMessage(kod: string, content: string, who: TherapistId) {
  if (!isTherapistId(who)) throw new Error("Nieprawidłowy odbiorca")
  if (!content.trim() || content.length > MAX_MESSAGE_LENGTH) throw new Error("Nieprawidłowa treść")
  const patient = await patientByCode(kod)
  if (!patient?.practitioner_id) throw new Error("Nie znaleziono fizjoterapeuty")

  const { data, error } = await createServiceClient()
    .from("messages")
    .insert({
      practitioner_id: patient.practitioner_id,
      patient_id: patient.id,
      sender_type: "patient",
      content: withTherapistTag(who, content.trim()),
    })
    .select(COLS)
    .single()

  if (error) throw new Error(error.message)
  return readTherapist(data)
}

/** Dymek czatu pacjenta: ile odpowiedzi jeszcze nie widział, osobno dla każdej osoby. */
export async function getPatientUnread(kod: string): Promise<Record<TherapistId, number>> {
  const counts = { wojtek: 0, asia: 0 }
  const patient = await patientByCode(kod)
  if (!patient) return counts
  const { data } = await createServiceClient()
    .from("messages")
    .select("content")
    .eq("patient_id", patient.id)
    .eq("sender_type", "practitioner")
    .is("read_at", null)
    .is("deleted_at", null)
  for (const m of data ?? []) counts[readTherapist(m).therapist]++
  return counts
}

/** Pacjent otworzył rozmowę — odpowiedzi fizjoterapeuty są przeczytane („Wyświetlono” u terapeuty). */
export async function markPatientMessagesRead(kod: string, who: TherapistId): Promise<void> {
  const patient = await patientByCode(kod)
  if (!patient) return
  const unread = createServiceClient()
    .from("messages")
    .update({ read_at: new Date().toISOString() })
    .eq("patient_id", patient.id)
    .eq("sender_type", "practitioner")
    .is("read_at", null)
  await (who === "asia" ? unread.like("content", ASIA_LIKE) : unread.not("content", "like", ASIA_LIKE))
}
