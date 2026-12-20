import { createClient, getAuthUser } from "@/lib/supabase/server"
import { createServiceClient } from "@/lib/supabase/service"
import { getSurveyMeta } from "@/lib/survey-meta"
import {
  analyzePain,
  analyzeQuestionnaires,
  outcomesSummary,
  type InstrumentOutcome,
  type OutcomeMarker,
  type PainOutcome,
  type QuestionDef,
} from "@/lib/analytics/outcomes"

/** Ile wstecz analizujemy oceny bólu i kwestionariusze. */
const HISTORY_DAYS = 365

export type PatientOutcomes = {
  pain: PainOutcome
  instruments: InstrumentOutcome[]
  markers: OutcomeMarker[]
  summary: string[]
}

/**
 * Dane do sekcji „Miary wyników” w profilu pacjenta (tylko serwer).
 *
 * Dane pacjenta (logi, odpowiedzi, programy) idą zwykłym klientem przez RLS.
 * Definicje ankiet i pytań — klientem serwisowym, bo gotowe ankiety są globalne
 * (practitioner_id = NULL) i RLS ich nie przepuszcza; zawężamy do globalnych + własnych
 * (to samo co lib/survey-meta.ts).
 */
export async function getPatientOutcomes(patientId: string): Promise<PatientOutcomes | null> {
  const user = await getAuthUser()
  if (!user) return null
  const supabase = await createClient()

  const since = new Date(Date.now() - HISTORY_DAYS * 24 * 60 * 60 * 1000).toISOString()

  const [logsRes, responsesRes, programsRes, protocolsRes] = await Promise.all([
    supabase
      .from("patient_exercise_logs")
      .select("logged_at, pain_after")
      .eq("patient_id", patientId)
      .not("pain_after", "is", null)
      .gte("logged_at", since)
      .order("logged_at", { ascending: true })
      .limit(5000),
    supabase
      .from("patient_survey_responses")
      .select("id, survey_id, answers, completed_at")
      .eq("patient_id", patientId)
      .gte("completed_at", since)
      .order("completed_at", { ascending: true })
      .limit(1000),
    supabase
      .from("patient_programs")
      .select("id, name, start_date")
      .eq("patient_id", patientId)
      .eq("practitioner_id", user.id),
    supabase
      .from("patient_protocols")
      .select("id, start_date, custom_name, rehabilitation_protocols(name)")
      .eq("patient_id", patientId)
      .eq("practitioner_id", user.id),
  ])

  const logs = (logsRes.data ?? []).map((l) => ({ loggedAt: l.logged_at as string, painAfter: l.pain_after as number | null }))
  const responses = (responsesRes.data ?? []) as {
    id: string
    survey_id: string
    answers: Record<string, unknown>
    completed_at: string
  }[]

  // Definicje ankiet + pytań
  const meta = await getSurveyMeta(user.id, responses.map((r) => r.survey_id))
  const surveys = new Map<string, { name: string; questions: QuestionDef[] }>()
  if (meta.size) {
    const { data: questions } = await createServiceClient()
      .from("survey_questions")
      .select("id, survey_id, order, type, options, min_value, max_value")
      .in("survey_id", [...meta.keys()])
    for (const [id, m] of meta) surveys.set(id, { name: m.name, questions: [] })
    for (const q of questions ?? []) {
      const options = typeof q.options === "string" ? safeParseOptions(q.options) : (q.options as string[] | null)
      surveys.get(q.survey_id)?.questions.push({
        id: q.id,
        order: q.order,
        type: q.type,
        options,
        min_value: q.min_value,
        max_value: q.max_value,
      })
    }
  }

  // Znaczniki: start programów (każda faza protokołu tworzy osobny program) i protokołów.
  const markers: OutcomeMarker[] = []
  for (const p of programsRes.data ?? []) {
    // „Kwestionariusze” to techniczny program-kontener na ankiety (assignSurveyToPatient)
    if (!p.start_date || p.name === "Kwestionariusze") continue
    markers.push({ date: String(p.start_date).slice(0, 10), label: p.name, kind: "program" })
  }
  for (const pp of protocolsRes.data ?? []) {
    if (!pp.start_date) continue
    const proto = Array.isArray(pp.rehabilitation_protocols) ? pp.rehabilitation_protocols[0] : pp.rehabilitation_protocols
    const name = pp.custom_name || (proto as { name?: string } | null)?.name || "Protokół"
    markers.push({ date: String(pp.start_date).slice(0, 10), label: name, kind: "protocol" })
  }
  markers.sort((a, b) => a.date.localeCompare(b.date))

  const pain = analyzePain(logs)
  const instruments = analyzeQuestionnaires(responses, surveys)

  return { pain, instruments, markers, summary: outcomesSummary(pain, instruments, markers) }
}

function safeParseOptions(s: string): string[] | null {
  try {
    const v = JSON.parse(s)
    return Array.isArray(v) ? v.map(String) : null
  } catch {
    return null
  }
}
