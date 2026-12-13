"use server"

import { createClient, getAuthUser } from "@/lib/supabase/server"
import { patientPortalLink, patientSurveyLink, sendProgramLinkEmail, sendSurveyLinkEmail } from "@/lib/email"
import { sendSms } from "@/lib/sms"
import { getSurveyMeta } from "@/lib/survey-meta"

export type SendLinkResult = { ok: true; to: string } | { ok: false; error: string }
type Result = SendLinkResult

/**
 * Ponownie wysyła pacjentowi link do jego panelu z programem — mailem albo SMS-em.
 * Błędy zwracamy jako wartość (a nie wyjątek), żeby przycisk mógł pokazać powód.
 */
export async function sendPatientProgramLink(patientId: string, channel: "email" | "sms"): Promise<Result> {
  const user = await getAuthUser()
  if (!user) return { ok: false, error: "Brak autoryzacji" }

  const supabase = await createClient()
  const [{ data: patient }, { data: practitioner }, { data: programs }] = await Promise.all([
    supabase
      .from("patients")
      .select("first_name, last_name, email, phone, access_code")
      .eq("id", patientId)
      .eq("practitioner_id", user.id)
      .single(),
    supabase.from("practitioners").select("first_name, last_name").eq("id", user.id).single(),
    supabase
      .from("patient_programs")
      .select("name")
      .eq("patient_id", patientId)
      .eq("status", "active")
      .order("created_at", { ascending: true }),
  ])

  if (!patient) return { ok: false, error: "Nie znaleziono pacjenta" }

  if (channel === "email") {
    if (!patient.email) return { ok: false, error: "Pacjent nie ma adresu e-mail" }
    try {
      await sendProgramLinkEmail({
        toEmail: patient.email,
        patientName: `${patient.first_name} ${patient.last_name}`.trim(),
        programNames: (programs ?? []).map((p) => p.name),
        accessCode: patient.access_code,
        practitionerName: practitioner
          ? `${practitioner.first_name} ${practitioner.last_name}`.trim()
          : "Twój fizjoterapeuta",
      })
      return { ok: true, to: patient.email }
    } catch (e) {
      console.error("[email] Nie wysłano linku do programu:", e)
      return { ok: false, error: "Nie udało się wysłać maila" }
    }
  }

  if (!patient.phone) return { ok: false, error: "Pacjent nie ma numeru telefonu" }

  const link = patientPortalLink(patient.access_code)
  // Bez polskich znaków i w 160 znakach = 1 SMS. Przy bardzo długim imieniu pomijamy je.
  const withName = `Para Leczy: ${patient.first_name}, Twoj program cwiczen: ${link}`
  const message = withName.length <= 160 ? withName : `Para Leczy: Twoj program cwiczen: ${link}`

  const res = await sendSms(patient.phone, message)
  if (!res.ok) return { ok: false, error: res.error }
  return { ok: true, to: patient.phone }
}

/**
 * Link prosto do konkretnego kwestionariusza — mailem albo SMS-em.
 * Przypisanie musi należeć do pacjenta tego klinicysty.
 */
export async function sendPatientSurveyLink(assignmentId: string, channel: "email" | "sms"): Promise<Result> {
  const user = await getAuthUser()
  if (!user) return { ok: false, error: "Brak autoryzacji" }

  const supabase = await createClient()
  const { data: assignment } = await supabase
    .from("patient_program_surveys")
    .select("id, survey_id, patient_programs!inner(patient_id)")
    .eq("id", assignmentId)
    .single()
  const owner = assignment?.patient_programs as unknown as { patient_id: string } | null
  if (!assignment || !owner) return { ok: false, error: "Nie znaleziono kwestionariusza" }

  const [{ data: patient }, { data: practitioner }] = await Promise.all([
    supabase
      .from("patients")
      .select("first_name, last_name, email, phone, access_code")
      .eq("id", owner.patient_id)
      .eq("practitioner_id", user.id)
      .single(),
    supabase.from("practitioners").select("first_name, last_name").eq("id", user.id).single(),
  ])
  if (!patient) return { ok: false, error: "Nie znaleziono pacjenta" }

  const surveyName = (await getSurveyMeta(user.id, [assignment.survey_id])).get(assignment.survey_id)?.name ?? "Kwestionariusz"
  const link = patientSurveyLink(patient.access_code, assignment.id)

  if (channel === "email") {
    if (!patient.email) return { ok: false, error: "Pacjent nie ma adresu e-mail" }
    try {
      await sendSurveyLinkEmail({
        toEmail: patient.email,
        patientName: `${patient.first_name} ${patient.last_name}`.trim(),
        surveyName,
        link,
        practitionerName: practitioner
          ? `${practitioner.first_name} ${practitioner.last_name}`.trim()
          : "Twój fizjoterapeuta",
      })
      return { ok: true, to: patient.email }
    } catch (e) {
      console.error("[email] Nie wysłano linku do kwestionariusza:", e)
      return { ok: false, error: "Nie udało się wysłać maila" }
    }
  }

  if (!patient.phone) return { ok: false, error: "Pacjent nie ma numeru telefonu" }
  const withName = `Para Leczy: ${patient.first_name}, prosimy o wypelnienie ankiety: ${link}`
  const message = withName.length <= 160 ? withName : `Para Leczy: prosimy o wypelnienie ankiety: ${link}`
  const res = await sendSms(patient.phone, message)
  if (!res.ok) return { ok: false, error: res.error }
  return { ok: true, to: patient.phone }
}
