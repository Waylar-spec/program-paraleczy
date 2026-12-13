import { createServiceClient } from "@/lib/supabase/service"
import { generateAccessCode } from "@/lib/access-code"
import { findMatch, normEmail, splitName, type OrdoPatientInput, type ProgramPatient } from "@/lib/ordo-match"

export type { OrdoPatientInput }

/**
 * Synchronizacja pacjentów z kalendarza Ordo → Program.
 *
 * Kierunek jest tylko jeden: Ordo wysyła dane, Program je zapisuje. Program nigdy
 * nie usuwa ani nie nadpisuje istniejących danych pacjenta — tylko uzupełnia puste
 * pola (telefon, e-mail), dopina powiązanie `ordo_patient_id` i datę wizyty.
 *
 * Reguły dopasowania: ordo-match.ts.
 */

export type SyncResult = { action: "linked" | "updated" | "created" | "unchanged"; patientId: string }

async function resolvePractitionerId(sb: ReturnType<typeof createServiceClient>) {
  if (process.env.ORDO_SYNC_PRACTITIONER_ID) return process.env.ORDO_SYNC_PRACTITIONER_ID
  const { data } = await sb.from("practitioners").select("id").order("created_at", { ascending: true }).limit(1).single()
  if (!data) throw new Error("Brak klinicysty w Programie")
  return data.id as string
}

export async function upsertPatientFromOrdo(input: OrdoPatientInput, attempt = 0): Promise<SyncResult> {
  const sb = createServiceClient()
  const practitionerId = await resolvePractitionerId(sb)

  const { data: patients, error } = await sb
    .from("patients")
    .select("id, first_name, last_name, email, phone, ordo_patient_id, archived_at, last_visit_at")
    .eq("practitioner_id", practitionerId)
  if (error) throw new Error(error.message)

  const visitAt = input.visitAt ? new Date(input.visitAt) : null
  const validVisit = visitAt && !isNaN(visitAt.getTime()) ? visitAt : null
  const match = findMatch((patients ?? []) as ProgramPatient[], input)

  if (match) {
    const update: Record<string, string | null> = {}
    if (input.ordoPatientId && !match.ordo_patient_id) update.ordo_patient_id = input.ordoPatientId
    if (!match.phone && input.phone?.trim()) update.phone = input.phone.trim().slice(0, 20)
    if (!match.email && normEmail(input.email)) update.email = normEmail(input.email)
    if (validVisit && (!match.last_visit_at || new Date(match.last_visit_at) < validVisit)) {
      update.last_visit_at = validVisit.toISOString()
    }
    // Pacjent z archiwum, który właśnie umówił wizytę, wraca na listę
    if (match.archived_at && validVisit && validVisit.getTime() > Date.now() - 7 * 86400_000) {
      update.archived_at = null
    }

    if (Object.keys(update).length === 0) return { action: "unchanged", patientId: match.id }
    const { error: upErr } = await sb.from("patients").update(update).eq("id", match.id)
    if (upErr) throw new Error(upErr.message)
    return { action: update.ordo_patient_id ? "linked" : "updated", patientId: match.id }
  }

  const { firstName, lastName } = splitName(input.name)
  const { data: created, error: insErr } = await sb
    .from("patients")
    .insert({
      practitioner_id: practitionerId,
      first_name: firstName,
      last_name: lastName,
      email: normEmail(input.email),
      phone: input.phone?.trim().slice(0, 20) || null,
      access_code: generateAccessCode(),
      ordo_patient_id: input.ordoPatientId || null,
      last_visit_at: validVisit?.toISOString() ?? null,
    })
    .select("id")
    .single()

  if (insErr) {
    // 23505 = unikalność: wylosowany kod dostępu już istnieje albo równoległe
    // wywołanie właśnie założyło tego pacjenta → po prostu próbujemy jeszcze raz.
    if (insErr.code === "23505" && attempt < 3) return upsertPatientFromOrdo(input, attempt + 1)
    throw new Error(insErr.message)
  }
  return { action: "created", patientId: created.id }
}
