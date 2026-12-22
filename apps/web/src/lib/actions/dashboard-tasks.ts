"use server"

import { revalidatePath } from "next/cache"
import { createClient, getAuthUser } from "@/lib/supabase/server"
import { advancePhase } from "@/lib/actions/protocols"
import { EASIER_DONE_LINE, EASIER_MARKER } from "@/lib/phase-requests"
import { createServiceClient } from "@/lib/supabase/service"

type PpRef = { patientProtocolId: string; patientId: string }

/** Przejście na kolejną fazę dla jednego lub wielu pacjentów (przycisk i „Zatwierdź wszystkie”). */
export async function advancePhases(refs: PpRef[]): Promise<{ ok: number; failed: number }> {
  const user = await getAuthUser()
  if (!user) throw new Error("Brak autoryzacji")
  let ok = 0
  let failed = 0
  for (const r of refs.slice(0, 200)) {
    try {
      await advancePhase(r.patientProtocolId, r.patientId)
      ok++
    } catch {
      failed++
    }
  }
  revalidatePath("/dzis")
  return { ok, failed }
}

/** Kończy protokoły (np. porzucone: brak ćwiczeń od 30 dni) i programy z ich faz. */
export async function completeProtocols(refs: PpRef[]): Promise<{ ok: number }> {
  const supabase = await createClient()
  const user = await getAuthUser()
  if (!user) throw new Error("Brak autoryzacji")
  let ok = 0
  for (const r of refs.slice(0, 500)) {
    const { data: pp } = await supabase
      .from("patient_protocols")
      .select("protocol_id")
      .eq("id", r.patientProtocolId)
      .eq("practitioner_id", user.id)
      .single()
    if (!pp) continue
    await supabase.from("patient_protocols").update({ status: "completed" }).eq("id", r.patientProtocolId).eq("practitioner_id", user.id)
    const { data: phases } = await supabase.from("protocol_phases").select("template_id").eq("protocol_id", pp.protocol_id)
    const templateIds = (phases ?? []).map((p) => p.template_id).filter((t): t is string => !!t)
    if (templateIds.length) {
      await supabase
        .from("patient_programs")
        .update({ status: "completed", updated_at: new Date().toISOString() })
        .eq("patient_id", r.patientId)
        .eq("practitioner_id", user.id)
        .eq("status", "active")
        .in("template_id", templateIds)
    }
    ok++
  }
  revalidatePath("/dzis")
  return { ok }
}

/** Odhacza prośbę pacjenta o łatwiejszy etap (np. po ręcznej zmianie ćwiczeń) albo cofa odhaczenie. */
export async function setEasierRequestDone(messageId: string, done: boolean) {
  const user = await getAuthUser()
  if (!user) throw new Error("Brak autoryzacji")
  const sb = createServiceClient()
  const { data: msg } = await sb
    .from("messages")
    .select("content, patient_id, read_at")
    .eq("id", messageId)
    .eq("practitioner_id", user.id)
    .eq("sender_type", "patient")
    .is("deleted_at", null)
    .maybeSingle()
  if (!msg?.content.startsWith(EASIER_MARKER)) throw new Error("Nie znaleziono prośby")

  const isDone = msg.content.endsWith(EASIER_DONE_LINE)
  if (isDone !== done) {
    const { error } = await sb
      .from("messages")
      .update({
        content: done ? msg.content + EASIER_DONE_LINE : msg.content.slice(0, -EASIER_DONE_LINE.length),
        read_at: msg.read_at ?? new Date().toISOString(),
      })
      .eq("id", messageId)
    if (error) throw new Error(error.message)
  }
  revalidatePath("/dzis")
  revalidatePath(`/pacjenci/${msg.patient_id}`)
}

/** Przedłuża program po terminie o N tygodni (od dziś). */
export async function extendProgram(programId: string, weeks = 4) {
  const supabase = await createClient()
  const user = await getAuthUser()
  if (!user) throw new Error("Brak autoryzacji")
  const end = new Date(Date.now() + weeks * 7 * 86400000).toISOString().slice(0, 10)
  const { error } = await supabase
    .from("patient_programs")
    .update({ end_date: end, updated_at: new Date().toISOString() })
    .eq("id", programId)
    .eq("practitioner_id", user.id)
  if (error) throw new Error(error.message)
  revalidatePath("/dzis")
}

/** Kończy program po terminie. */
export async function finishProgram(programId: string) {
  const supabase = await createClient()
  const user = await getAuthUser()
  if (!user) throw new Error("Brak autoryzacji")
  const { error } = await supabase
    .from("patient_programs")
    .update({ status: "completed", updated_at: new Date().toISOString() })
    .eq("id", programId)
    .eq("practitioner_id", user.id)
  if (error) throw new Error(error.message)
  revalidatePath("/dzis")
}
