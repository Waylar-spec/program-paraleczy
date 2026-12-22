"use server"

import { isTherapistId, readTherapist, withTherapistTag, type TherapistId } from "@/lib/therapist"
import { createClient, getAuthUser } from "@/lib/supabase/server"
import { getVasFirstQuestions } from "@/lib/survey-meta"
import { warsawDate, warsawDateOfUtcTimestamp } from "@/lib/dates"

export async function getPatientAdherence(patientId: string) {
  const supabase = await createClient()
  const user = await getAuthUser()
  if (!user) return []

  // Get active programs with their items
  const { data: programs } = await supabase
    .from("patient_programs")
    .select(`
      id, name, start_date, end_date, status,
      patient_program_items(id)
    `)
    .eq("patient_id", patientId)
    .eq("practitioner_id", user.id)
    .order("created_at", { ascending: false })

  if (!programs?.length) return []

  // Get logs for the last 30 days for all programs
  const since = new Date()
  since.setDate(since.getDate() - 30)

  const { data: logs } = await supabase
    .from("patient_exercise_logs")
    .select("program_id, program_item_id, logged_at, pain_after")
    .eq("patient_id", patientId)
    .gte("logged_at", since.toISOString())

  const logsByProgram = new Map<string, typeof logs>()
  for (const log of logs ?? []) {
    const arr = logsByProgram.get(log.program_id) ?? []
    arr.push(log)
    logsByProgram.set(log.program_id, arr)
  }

  return programs.map((prog) => {
    const totalItems = (prog.patient_program_items ?? []).length
    const progLogs = logsByProgram.get(prog.id) ?? []

    // Unique items done (last 30 days)
    const doneLast30 = new Set(progLogs.map((l) => l.program_item_id)).size
    const pct = totalItems > 0 ? Math.round((doneLast30 / totalItems) * 100) : 0

    // Last activity
    const lastLog = progLogs.sort((a, b) => new Date(b.logged_at).getTime() - new Date(a.logged_at).getTime())[0]

    // Average pain (last 30 days, excluding nulls)
    const painsWithValues = progLogs.filter((l) => l.pain_after !== null)
    const avgPain = painsWithValues.length
      ? Math.round(painsWithValues.reduce((s, l) => s + (l.pain_after ?? 0), 0) / painsWithValues.length * 10) / 10
      : null

    // Daily activity last 7 days
    // Dni liczone wg czasu polskiego (logged_at to UTC bez strefy, serwer działa w UTC)
    const logsByDay = new Map<string, number>()
    for (const l of progLogs) {
      const day = warsawDateOfUtcTimestamp(l.logged_at)
      logsByDay.set(day, (logsByDay.get(day) ?? 0) + 1)
    }
    const dayAgo = (i: number) => warsawDate(new Date(Date.now() - i * 86400_000))

    const last7: { date: string; done: number }[] = []
    for (let i = 6; i >= 0; i--) {
      const dateStr = dayAgo(i)
      const done = logsByDay.get(dateStr) ?? 0
      last7.push({ date: dateStr, done })
    }

    // Daily activity last 30 days
    const last30: { date: string; done: number; expected: number }[] = []
    for (let i = 29; i >= 0; i--) {
      const dateStr = dayAgo(i)
      const done = logsByDay.get(dateStr) ?? 0
      last30.push({ date: dateStr, done, expected: totalItems })
    }

    return {
      programId: prog.id,
      programName: prog.name,
      status: prog.status,
      totalItems,
      adherencePct: pct,
      lastActivityAt: lastLog?.logged_at ?? null,
      avgPain,
      last7days: last7,
      last30days: last30,
    }
  })
}

export type VasPoint = {
  date: string
  /** Średni ból po sesjach ćwiczeń tego dnia (pain_after, 0–10) */
  session?: number
  /** Wynik kwestionariusza VAS tego dnia */
  survey?: number
}

/**
 * Ból w czasie (ostatnie 90 dni): oceny po sesjach ćwiczeń + kwestionariusz VAS.
 * Wcześniej szukało ankiety o nazwie dokładnie „VAS” (w bazie: „VAS — Skala bólu”),
 * więc wykres był zawsze pusty, a oceny z sesji w ogóle go nie zasilały.
 */
export async function getPatientVasData(patientId: string): Promise<VasPoint[]> {
  const supabase = await createClient()
  const user = await getAuthUser()
  if (!user) return []

  const since = new Date()
  since.setDate(since.getDate() - 90)
  const sinceIso = since.toISOString()

  const [{ data: logs }, firstQ] = await Promise.all([
    supabase
      .from("patient_exercise_logs")
      .select("logged_at, pain_after")
      .eq("patient_id", patientId)
      .not("pain_after", "is", null)
      .gte("logged_at", sinceIso),
    getVasFirstQuestions(user.id),
  ])

  const byDay = new Map<string, { sum: number; n: number; survey?: number }>()
  const day = warsawDateOfUtcTimestamp

  for (const l of logs ?? []) {
    if (l.pain_after === null) continue
    const d = day(l.logged_at)
    const e = byDay.get(d) ?? { sum: 0, n: 0 }
    e.sum += l.pain_after
    e.n += 1
    byDay.set(d, e)
  }

  const vasIds = [...firstQ.keys()]
  if (vasIds.length) {
    const { data: responses } = await supabase
      .from("patient_survey_responses")
      .select("survey_id, answers, completed_at")
      .eq("patient_id", patientId)
      .in("survey_id", vasIds)
      .gte("completed_at", sinceIso)
      .order("completed_at", { ascending: true })
    for (const r of responses ?? []) {
      const qid = firstQ.get(r.survey_id)
      const num = qid ? Number((r.answers as Record<string, unknown>)[qid]) : NaN
      if (isNaN(num)) continue
      const d = day(r.completed_at)
      const e = byDay.get(d) ?? { sum: 0, n: 0 }
      e.survey = num // przy kilku tego samego dnia — ostatnia
      byDay.set(d, e)
    }
  }

  return [...byDay.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, e]) => ({
      date,
      ...(e.n ? { session: Math.round((e.sum / e.n) * 10) / 10 } : {}),
      ...(e.survey !== undefined ? { survey: e.survey } : {}),
    }))
}

export async function getMessages(patientId: string) {
  const supabase = await createClient()
  const user = await getAuthUser()
  if (!user) return []

  const { data } = await supabase
    .from("messages")
    .select("id, sender_type, content, read_at, created_at, edited_at, deleted_at")
    .eq("patient_id", patientId)
    .eq("practitioner_id", user.id)
    .order("created_at", { ascending: true })

  return (data ?? []).map(readTherapist)
}

const MAX_MESSAGE_LENGTH = 5000

export async function sendMessage(patientId: string, content: string, as: TherapistId = "wojtek") {
  const supabase = await createClient()
  const user = await getAuthUser()
  if (!user) throw new Error("Brak autoryzacji")
  if (!content.trim() || content.length > MAX_MESSAGE_LENGTH) throw new Error("Nieprawidłowa treść")

  const { data, error } = await supabase
    .from("messages")
    .insert({
      practitioner_id: user.id,
      patient_id: patientId,
      sender_type: "practitioner",
      content: withTherapistTag(isTherapistId(as) ? as : "wojtek", content.trim()),
    })
    .select("id, sender_type, content, read_at, created_at, edited_at, deleted_at")
    .single()

  if (error) throw new Error(error.message)
  return readTherapist(data)
}

/** Czyja to wiadomość — zmiana treści nie może przenieść jej do rozmowy z kimś innym. */
async function therapistOf(supabase: Awaited<ReturnType<typeof createClient>>, messageId: string): Promise<TherapistId> {
  const { data } = await supabase.from("messages").select("content").eq("id", messageId).maybeSingle()
  return data ? readTherapist(data).therapist : "wojtek"
}

/** Edycja własnej (klinicysty) wiadomości. Pacjent zobaczy nową treść z dopiskiem „edytowano”. */
export async function editMessage(messageId: string, content: string) {
  const supabase = await createClient()
  const user = await getAuthUser()
  if (!user) throw new Error("Brak autoryzacji")
  if (!content.trim() || content.length > MAX_MESSAGE_LENGTH) throw new Error("Nieprawidłowa treść")

  const therapist = await therapistOf(supabase, messageId)
  const { data, error } = await supabase
    .from("messages")
    .update({ content: withTherapistTag(therapist, content.trim()), edited_at: new Date().toISOString() })
    .eq("id", messageId)
    .eq("practitioner_id", user.id)
    .eq("sender_type", "practitioner")
    .is("deleted_at", null)
    .select("id, sender_type, content, read_at, created_at, edited_at, deleted_at")
    .single()

  if (error) throw new Error(error.message)
  return readTherapist(data)
}

/** Usunięcie własnej wiadomości — treść znika, w czacie zostaje „Wiadomość usunięta”. */
export async function deleteMessage(messageId: string) {
  const supabase = await createClient()
  const user = await getAuthUser()
  if (!user) throw new Error("Brak autoryzacji")

  const therapist = await therapistOf(supabase, messageId)
  const { data, error } = await supabase
    .from("messages")
    .update({ content: withTherapistTag(therapist, ""), deleted_at: new Date().toISOString() })
    .eq("id", messageId)
    .eq("practitioner_id", user.id)
    .eq("sender_type", "practitioner")
    .select("id, sender_type, content, read_at, created_at, edited_at, deleted_at")
    .single()

  if (error) throw new Error(error.message)
  return readTherapist(data)
}

export async function markMessagesRead(patientId: string) {
  const supabase = await createClient()
  const user = await getAuthUser()
  if (!user) return

  await supabase
    .from("messages")
    .update({ read_at: new Date().toISOString() })
    .eq("patient_id", patientId)
    .eq("practitioner_id", user.id)
    .eq("sender_type", "patient")
    .is("read_at", null)
}

export async function getUnreadCounts(practitionerId: string) {
  const supabase = await createClient()

  const { data } = await supabase
    .from("messages")
    .select("patient_id")
    .eq("practitioner_id", practitionerId)
    .eq("sender_type", "patient")
    .is("read_at", null)

  const counts = new Map<string, number>()
  for (const row of data ?? []) {
    counts.set(row.patient_id, (counts.get(row.patient_id) ?? 0) + 1)
  }
  return counts
}

export async function getAllConversations(archived = false) {
  const supabase = await createClient()
  const user = await getAuthUser()
  if (!user) return []

  // Get archived patient IDs
  const { data: archiveRows } = await supabase
    .from("conversation_archives")
    .select("patient_id")
    .eq("practitioner_id", user.id)

  const archivedIds = new Set((archiveRows ?? []).map((r: { patient_id: string }) => r.patient_id))

  // Only patients who have at least one message, sorted by most recent
  const { data: lastMessages } = await supabase
    .from("messages")
    .select("patient_id, content, sender_type, created_at, read_at")
    .eq("practitioner_id", user.id)
    .order("created_at", { ascending: false })

  if (!lastMessages?.length) return []

  // Deduplicate — one latest message per patient
  type MsgRow = NonNullable<typeof lastMessages>[number] & { therapist: TherapistId }
  const byPatient = new Map<string, MsgRow>()
  for (const msg of lastMessages) {
    if (!byPatient.has(msg.patient_id)) byPatient.set(msg.patient_id, readTherapist(msg))
  }

  // IDs of patients who actually have messages, in order of last message
  const patientIdsWithMessages = [...byPatient.keys()]

  // Filter by archive state
  const filteredIds = patientIdsWithMessages.filter((pid) =>
    archived ? archivedIds.has(pid) : !archivedIds.has(pid)
  )

  if (!filteredIds.length) return []

  // Fetch patient info only for those who have messages
  const { data: patients } = await supabase
    .from("patients")
    .select("id, first_name, last_name")
    .eq("practitioner_id", user.id)
    .is("archived_at", null)
    .in("id", filteredIds)

  if (!patients?.length) return []

  // Build a lookup map for fast access
  const patientMap = new Map(patients.map((p) => [p.id, p]))

  // Unread counts
  const { data: unread } = await supabase
    .from("messages")
    .select("patient_id")
    .eq("practitioner_id", user.id)
    .eq("sender_type", "patient")
    .is("read_at", null)

  const unreadCounts = new Map<string, number>()
  for (const row of unread ?? []) {
    unreadCounts.set(row.patient_id, (unreadCounts.get(row.patient_id) ?? 0) + 1)
  }

  // Unread conversations first, then by most recent message (sort is stable,
  // so each group keeps the newest-first order from the query).
  return filteredIds
    .map((pid) => {
      const patient = patientMap.get(pid)
      if (!patient) return null
      return {
        patient,
        lastMessage: byPatient.get(pid) ?? null,
        unreadCount: unreadCounts.get(pid) ?? 0,
      }
    })
    .filter(Boolean)
    .sort((a, b) => Number(b!.unreadCount > 0) - Number(a!.unreadCount > 0)) as { patient: { id: string; first_name: string; last_name: string }; lastMessage: MsgRow | null; unreadCount: number }[]
}

export async function archiveConversation(patientId: string) {
  const supabase = await createClient()
  const user = await getAuthUser()
  if (!user) throw new Error("Brak autoryzacji")

  await supabase
    .from("conversation_archives")
    .upsert({ practitioner_id: user.id, patient_id: patientId }, { onConflict: "practitioner_id,patient_id", ignoreDuplicates: true })

  const { revalidatePath } = await import("next/cache")
  revalidatePath("/komunikacja")
}

export async function unarchiveConversation(patientId: string) {
  const supabase = await createClient()
  const user = await getAuthUser()
  if (!user) throw new Error("Brak autoryzacji")

  await supabase
    .from("conversation_archives")
    .delete()
    .eq("practitioner_id", user.id)
    .eq("patient_id", patientId)

  const { revalidatePath } = await import("next/cache")
  revalidatePath("/komunikacja")
}

export async function deleteConversation(patientId: string) {
  const supabase = await createClient()
  const user = await getAuthUser()
  if (!user) throw new Error("Brak autoryzacji")

  await supabase
    .from("messages")
    .delete()
    .eq("patient_id", patientId)
    .eq("practitioner_id", user.id)

  // Also remove from archives
  await supabase
    .from("conversation_archives")
    .delete()
    .eq("practitioner_id", user.id)
    .eq("patient_id", patientId)

  const { revalidatePath } = await import("next/cache")
  revalidatePath("/komunikacja")
}

/** Dymek czatu: łączna liczba nieprzeczytanych (lekko — tylko licznik). */
export async function getUnreadTotal(): Promise<number> {
  const supabase = await createClient()
  const user = await getAuthUser()
  if (!user) return 0
  const { count } = await supabase
    .from("messages")
    .select("id", { count: "exact", head: true })
    .eq("practitioner_id", user.id)
    .eq("sender_type", "patient")
    .is("read_at", null)
    .is("deleted_at", null)
  return count ?? 0
}

/** Dymek czatu na profilu pacjenta: imię i nazwisko do nagłówka okna. */
export async function getChatTarget(patientId: string): Promise<{ id: string; name: string } | null> {
  const supabase = await createClient()
  const user = await getAuthUser()
  if (!user) return null
  const { data } = await supabase
    .from("patients")
    .select("id, first_name, last_name")
    .eq("id", patientId)
    .eq("practitioner_id", user.id)
    .maybeSingle()
  return data ? { id: data.id, name: `${data.first_name} ${data.last_name}`.trim() } : null
}
