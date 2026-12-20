"use server"

import { revalidatePath } from "next/cache"
import { createClient, getAuthUser } from "@/lib/supabase/server"
import { generateAccessCode } from "@/lib/access-code"
import { isInactive, lastActivity } from "@/lib/patient-activity"


export async function createPatient(formData: {
  firstName: string
  lastName: string
  email?: string
  phone?: string
  birthYear?: number
  gender?: "male" | "female" | "other"
  notes?: string
}) {
  const supabase = await createClient()
  const user = await getAuthUser()
  if (!user) throw new Error("Brak autoryzacji")

  const accessCode = generateAccessCode()

  const { data, error } = await supabase
    .from("patients")
    .insert({
      practitioner_id: user.id,
      first_name: formData.firstName,
      last_name: formData.lastName,
      email: formData.email?.trim().toLowerCase() || null,
      phone: formData.phone?.trim() || null,
      birth_year: formData.birthYear || null,
      gender: formData.gender || null,
      notes: formData.notes || null,
      access_code: accessCode,
    })
    .select()
    .single()

  if (error) throw new Error(error.message)

  revalidatePath("/pacjenci")
  return data
}

const PATIENTS_PAGE_SIZE = 25
const MAX_ROWS = 5000

export type PatientsView = "all" | "inactive" | "archived"

const LIST_COLUMNS = `
  id,
  first_name,
  last_name,
  birth_year,
  gender,
  access_code,
  last_seen_at,
  last_visit_at,
  created_at,
  archived_at,
  patient_programs (
    id,
    name,
    status,
    start_date,
    end_date
  )
`

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function applyFilters<Q extends { is: any; not: any; or: any }>(query: Q, view: PatientsView, search: string): Q {
  query = view === "archived" ? query.not("archived_at", "is", null) : query.is("archived_at", null)

  if (search.trim()) {
    // Multi-word queries (e.g. "kamil ro") should match across first_name + last_name,
    // so each word must match at least one of the two columns (AND across words, OR across columns).
    const words = search.trim().split(/\s+/).filter(Boolean)
    for (const word of words) {
      const safe = word.replace(/[,()%]/g, "")
      if (!safe) continue
      query = query.or(`first_name.ilike.%${safe}%,last_name.ilike.%${safe}%`)
    }
  }
  return query
}

/** Nieaktywni liczeni w JS — kryterium łączy kilka dat i programy, czego nie da się wyrazić jednym filtrem PostgREST. */
async function fetchInactive(practitionerId: string, search: string) {
  const supabase = await createClient()
  const { data, error } = await applyFilters(
    supabase.from("patients").select(LIST_COLUMNS).eq("practitioner_id", practitionerId),
    "inactive",
    search
  ).range(0, MAX_ROWS - 1)
  if (error) return []
  return (data ?? [])
    .filter((p) => isInactive(p))
    .sort((x, y) => lastActivity(x).getTime() - lastActivity(y).getTime())
}

export async function getPatients({
  view,
  archived = false,
  page = 0,
  search = "",
}: { view?: PatientsView; archived?: boolean; page?: number; search?: string } = {}) {
  const user = await getAuthUser()
  if (!user) return { data: [], count: 0 }
  const v: PatientsView = view ?? (archived ? "archived" : "all")

  if (v === "inactive") {
    const all = await fetchInactive(user.id, search)
    return {
      data: all.slice(page * PATIENTS_PAGE_SIZE, (page + 1) * PATIENTS_PAGE_SIZE),
      count: all.length,
    }
  }

  const supabase = await createClient()
  const query = applyFilters(
    supabase
      .from("patients")
      .select(LIST_COLUMNS, { count: "exact" })
      .eq("practitioner_id", user.id)
      .order("created_at", { ascending: false }),
    v,
    search
  ).range(page * PATIENTS_PAGE_SIZE, (page + 1) * PATIENTS_PAGE_SIZE - 1)

  const { data, error, count } = await query
  if (error) return { data: [], count: 0 }
  return { data: data ?? [], count: count ?? 0 }
}

/** Wszystkie id pasujące do widoku i wyszukiwania — do „zaznacz wszystkich” ponad stronami. */
export async function getPatientIds({ view, search = "" }: { view: PatientsView; search?: string }) {
  const user = await getAuthUser()
  if (!user) return []
  if (view === "inactive") return (await fetchInactive(user.id, search)).map((p) => p.id)

  const supabase = await createClient()
  const { data } = await applyFilters(
    supabase.from("patients").select("id").eq("practitioner_id", user.id),
    view,
    search
  ).range(0, MAX_ROWS - 1)
  return (data ?? []).map((p) => p.id as string)
}

/** Akcje grupowe — w paczkach, bo lista id trafia do URL-a zapytania PostgREST. */
async function forEachChunk(ids: string[], fn: (chunk: string[]) => PromiseLike<{ error: { message: string } | null }>) {
  for (let i = 0; i < ids.length; i += 100) {
    const { error } = await fn(ids.slice(i, i + 100))
    if (error) throw new Error(error.message)
  }
}

export async function archivePatients(ids: string[]) {
  const supabase = await createClient()
  const user = await getAuthUser()
  if (!user) throw new Error("Brak autoryzacji")
  const now = new Date().toISOString()
  await forEachChunk(ids, (chunk) =>
    supabase.from("patients").update({ archived_at: now }).in("id", chunk).eq("practitioner_id", user.id)
  )
  revalidatePath("/pacjenci")
  return ids.length
}

export async function unarchivePatients(ids: string[]) {
  const supabase = await createClient()
  const user = await getAuthUser()
  if (!user) throw new Error("Brak autoryzacji")
  await forEachChunk(ids, (chunk) =>
    supabase.from("patients").update({ archived_at: null }).in("id", chunk).eq("practitioner_id", user.id)
  )
  revalidatePath("/pacjenci")
  return ids.length
}

export async function deletePatients(ids: string[]) {
  const supabase = await createClient()
  const user = await getAuthUser()
  if (!user) throw new Error("Brak autoryzacji")
  await forEachChunk(ids, (chunk) =>
    supabase.from("patients").delete().in("id", chunk).eq("practitioner_id", user.id)
  )
  revalidatePath("/pacjenci")
  return ids.length
}

export async function getPatient(id: string) {
  const supabase = await createClient()
  const user = await getAuthUser()
  if (!user) return null

  const { data, error } = await supabase
    .from("patients")
    .select(`
      *,
      patient_programs (
        id,
        name,
        status,
        start_date,
        end_date,
        sessions_per_week
      )
    `)
    .eq("id", id)
    .eq("practitioner_id", user.id)
    .single()

  if (error) return null
  return data
}

export async function findPatientByEmail(email: string): Promise<{ id: string; first_name: string; last_name: string } | null> {
  if (!email.trim()) return null
  const supabase = await createClient()
  const user = await getAuthUser()
  if (!user) return null
  const { data } = await supabase
    .from("patients")
    .select("id, first_name, last_name")
    .eq("practitioner_id", user.id)
    .eq("email", email.trim().toLowerCase())
    .is("archived_at", null)
    .maybeSingle()
  return data ?? null
}

export async function getPatientsList() {
  const supabase = await createClient()
  const user = await getAuthUser()
  if (!user) return []

  const { data, error } = await supabase
    .from("patients")
    .select("id, first_name, last_name")
    .eq("practitioner_id", user.id)
    .is("archived_at", null)
    .order("last_name", { ascending: true })

  if (error) return []
  return data
}

export async function archivePatient(id: string) {
  const supabase = await createClient()
  const user = await getAuthUser()
  if (!user) throw new Error("Brak autoryzacji")

  const { error } = await supabase
    .from("patients")
    .update({ archived_at: new Date().toISOString() })
    .eq("id", id)
    .eq("practitioner_id", user.id)

  if (error) throw new Error(error.message)
  revalidatePath("/pacjenci")
}

export async function unarchivePatient(id: string) {
  const supabase = await createClient()
  const user = await getAuthUser()
  if (!user) throw new Error("Brak autoryzacji")

  const { error } = await supabase
    .from("patients")
    .update({ archived_at: null })
    .eq("id", id)
    .eq("practitioner_id", user.id)

  if (error) throw new Error(error.message)
  revalidatePath("/pacjenci")
}

export async function updatePatient(id: string, formData: {
  firstName: string
  lastName: string
  email?: string
  phone?: string
  birthYear?: number
  gender?: "male" | "female" | "other"
  notes?: string
}) {
  const supabase = await createClient()
  const user = await getAuthUser()
  if (!user) throw new Error("Brak autoryzacji")

  // Zapisujemy tylko pola, które formularz faktycznie przysłał. Wcześniej brakujące
  // pola (telefon, rok ur., płeć) były nadpisywane nullem przy każdej edycji.
  // Pusty string = świadome wyczyszczenie pola.
  const update: Record<string, string | number | null> = {
    first_name: formData.firstName,
    last_name: formData.lastName,
  }
  if (formData.email !== undefined) update.email = formData.email.trim().toLowerCase() || null
  if (formData.phone !== undefined) update.phone = formData.phone.trim() || null
  if (formData.birthYear !== undefined) update.birth_year = formData.birthYear || null
  if (formData.gender !== undefined) update.gender = formData.gender || null
  if (formData.notes !== undefined) update.notes = formData.notes || null

  const { error } = await supabase
    .from("patients")
    .update(update)
    .eq("id", id)
    .eq("practitioner_id", user.id)

  if (error) throw new Error(error.message)
  revalidatePath(`/pacjenci/${id}`)
}

export async function deletePatient(id: string) {
  const supabase = await createClient()
  const user = await getAuthUser()
  if (!user) throw new Error("Brak autoryzacji")

  const { error } = await supabase
    .from("patients")
    .delete()
    .eq("id", id)
    .eq("practitioner_id", user.id)

  if (error) throw new Error(error.message)
  revalidatePath("/pacjenci")
}
