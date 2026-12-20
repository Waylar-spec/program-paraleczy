"use server"

import { revalidatePath } from "next/cache"
import { getAuthUser } from "@/lib/supabase/server"
import { createServiceClient } from "@/lib/supabase/service"
import { patientSupplementsCart } from "@/lib/formeds"

const AFFILIATE_SUFFIX = "?sca_ref=11220768.wIBh3GWahK"

export type Supplement = {
  id: string
  formeds_handle: string
  name: string
  product_type: string | null
  image_url: string | null
  price: number | null
  description: string | null
  tags: string | null
  is_active: boolean
}

export type PatientSupplement = {
  id: string
  patient_id: string
  supplement_id: string
  practitioner_id: string | null
  notes: string | null
  created_at: string
  supplements: Supplement
}

// ── Read ─────────────────────────────────────────────────────────────────────

export async function getSupplements(search?: string): Promise<Supplement[]> {
  const user = await getAuthUser()
  if (!user) return []
  const sb = createServiceClient()
  let q = sb
    .from("supplements")
    .select("id, formeds_handle, name, product_type, image_url, price, description, tags, is_active")
    .eq("is_active", true)
    .order("name")

  if (search) {
    // Przecinki i nawiasy rozbijałyby filtr PostgREST .or() — usuwamy je z frazy
    const term = search.replace(/[,()*%\\]/g, " ").trim()
    if (term) q = q.or(`name.ilike.%${term}%,product_type.ilike.%${term}%,tags.ilike.%${term}%`)
  }

  const { data, error } = await q
  if (error) throw new Error(error.message)
  return data ?? []
}

/** Czy pacjent należy do zalogowanego klinicysty — akcje używają klienta serwisowego (bez RLS). */
async function ownsPatient(sb: ReturnType<typeof createServiceClient>, patientId: string, userId: string) {
  const { data } = await sb.from("patients").select("id").eq("id", patientId).eq("practitioner_id", userId).maybeSingle()
  return !!data
}

export async function getPatientSupplements(patientId: string): Promise<PatientSupplement[]> {
  const user = await getAuthUser()
  if (!user) return []
  const sb = createServiceClient()
  if (!(await ownsPatient(sb, patientId, user.id))) return []
  const { data, error } = await sb
    .from("patient_supplements")
    .select(`
      id, patient_id, supplement_id, practitioner_id, notes, created_at,
      supplements(id, formeds_handle, name, product_type, image_url, price, description, tags, is_active)
    `)
    .eq("patient_id", patientId)
    .order("created_at", { ascending: false })

  if (error) throw new Error(error.message)
  return (data ?? []) as unknown as PatientSupplement[]
}

// For patient portal — no auth required, uses service client
export async function getPatientSupplementsForPortal(patientId: string) {
  const sb = createServiceClient()
  const { data } = await sb
    .from("patient_supplements")
    .select(`
      id, notes,
      supplements(formeds_handle, name, product_type, image_url, price)
    `)
    .eq("patient_id", patientId)
    .order("created_at", { ascending: false })

  return (data ?? []).map((row: any) => ({
    id: row.id,
    notes: row.notes,
    name: row.supplements.name,
    product_type: row.supplements.product_type,
    image_url: row.supplements.image_url,
    price: row.supplements.price,
    affiliate_url: `https://formeds.pl/products/${row.supplements.formeds_handle}${AFFILIATE_SUFFIX}`,
  }))
}

// ── Write ─────────────────────────────────────────────────────────────────────

export async function prescribeSupplement(patientId: string, supplementId: string, notes?: string) {
  const user = await getAuthUser()
  if (!user) throw new Error("Brak autoryzacji")

  // Use service client to bypass RLS for insert
  const sb = createServiceClient()
  if (!(await ownsPatient(sb, patientId, user.id))) throw new Error("Brak uprawnień")
  const { error } = await sb
    .from("patient_supplements")
    .insert({
      patient_id: patientId,
      supplement_id: supplementId,
      practitioner_id: user.id,
      notes: notes || null,
    })

  if (error) throw new Error(error.message)
  revalidatePath(`/pacjenci/${patientId}`)
}

export async function removePatientSupplement(patientSupplementId: string, patientId: string) {
  // Wcześniej bez logowania — każdy mógł usunąć dowolną rekomendację po id
  const user = await getAuthUser()
  if (!user) throw new Error("Brak autoryzacji")
  const sb = createServiceClient()
  if (!(await ownsPatient(sb, patientId, user.id))) throw new Error("Brak uprawnień")
  const { error } = await sb
    .from("patient_supplements")
    .delete()
    .eq("id", patientSupplementId)
    .eq("patient_id", patientId)

  if (error) throw new Error(error.message)
  revalidatePath(`/pacjenci/${patientId}`)
}

// ── Koszyk Formeds: wszystkie przepisane suplementy jednym linkiem ──────────────

/** Panel klinicysty: link do skopiowania i wysłania pacjentowi (SMS, czat). */
export async function getPatientSupplementsCart(patientId: string) {
  const user = await getAuthUser()
  if (!user) throw new Error("Brak autoryzacji")
  const sb = createServiceClient()
  if (!(await ownsPatient(sb, patientId, user.id))) throw new Error("Brak uprawnień")
  return patientSupplementsCart(patientId)
}
