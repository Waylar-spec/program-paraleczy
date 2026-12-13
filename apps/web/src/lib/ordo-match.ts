/**
 * Reguły dopasowania pacjenta z Ordo do pacjenta Programu — czyste funkcje, bez bazy.
 * Używa ich endpoint synchronizacji (ordo-sync.ts) i skrypt importu / raportu na sucho,
 * dzięki czemu raport pokazuje dokładnie to, co potem zrobi zapis.
 *
 * Dopasowanie (w tej kolejności):
 *  1. ten sam `ordo_patient_id`
 *  2. ten sam telefon lub e-mail ORAZ zgodne imię i nazwisko
 *     (różne imię przy tym samym numerze = najczęściej rodzic i dziecko → osobny pacjent)
 *  3. jedyny niepowiązany pacjent o tym imieniu i nazwisku, bez sprzecznego telefonu/e-maila
 *  4. brak dopasowania → nowy pacjent
 */

export type OrdoPatientInput = {
  ordoPatientId?: string | null
  name: string
  email?: string | null
  phone?: string | null
  /** Termin wizyty (ISO). Gdy brak — sam pacjent, bez wizyty. */
  visitAt?: string | null
}

export type ProgramPatient = {
  id: string
  first_name: string
  last_name: string
  email: string | null
  phone: string | null
  ordo_patient_id: string | null
  archived_at: string | null
  last_visit_at: string | null
}

export const normPhone = (p?: string | null) => {
  if (!p) return null
  let d = p.replace(/\D/g, "")
  if (d.length === 11 && d.startsWith("48")) d = d.slice(2)
  if (d.length === 13 && d.startsWith("0048")) d = d.slice(4)
  return d.length >= 9 ? d : null
}

export const normEmail = (e?: string | null) => (e && e.trim() ? e.trim().toLowerCase() : null)

export const normName = (n?: string | null) =>
  (n ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/ł/g, "l")
    .replace(/Ł/g, "L")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim()

export function splitName(full: string): { firstName: string; lastName: string } {
  const parts = full.trim().split(/\s+/)
  return { firstName: parts[0] ?? "", lastName: parts.slice(1).join(" ") }
}

function sameName(p: ProgramPatient, ordoName: string) {
  const n = normName(ordoName)
  return normName(`${p.first_name} ${p.last_name}`) === n || normName(`${p.last_name} ${p.first_name}`) === n
}

/** Dwie niepuste wartości, które się różnią = sprzeczność (inna osoba). */
const conflicts = (a: string | null, b: string | null) => Boolean(a && b && a !== b)

export function findMatch(patients: ProgramPatient[], input: OrdoPatientInput): ProgramPatient | null {
  if (input.ordoPatientId) {
    const byId = patients.find((p) => p.ordo_patient_id === input.ordoPatientId)
    if (byId) return byId
  }

  const phone = normPhone(input.phone)
  const email = normEmail(input.email)

  // Ten sam kontakt i to samo imię i nazwisko — także gdy pacjent jest już powiązany z innym
  // rekordem Ordo: to wtedy duplikat tej samej osoby w kalendarzu, nie nowy człowiek.
  const byContact = patients.filter(
    (p) => ((phone && normPhone(p.phone) === phone) || (email && normEmail(p.email) === email)) && sameName(p, input.name)
  )
  if (byContact.length === 1) return byContact[0]
  if (byContact.length > 1) return null

  // Samo imię i nazwisko to słabszy sygnał: tylko wśród jeszcze niepowiązanych pacjentów
  const free = patients.filter((p) => !p.ordo_patient_id || p.ordo_patient_id === input.ordoPatientId)
  const byName = free.filter((p) => sameName(p, input.name))
  if (
    byName.length === 1 &&
    !conflicts(normPhone(byName[0].phone), phone) &&
    !conflicts(normEmail(byName[0].email), email)
  ) {
    return byName[0]
  }
  return null
}
