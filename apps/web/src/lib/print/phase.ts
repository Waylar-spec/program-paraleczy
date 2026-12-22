import "server-only"
import { createServiceClient } from "@/lib/supabase/service"

export type PrintPhase = {
  name: string
  protocolName: string
  patient_intro: string | null
  description: string | null
  goals: string | null
  rules: string | null
  duration_weeks: number | null
}

/** Faza protokołu, której zestawem ćwiczeń jest ten szablon (szablony ogólne jej nie mają). */
export async function getPhaseForTemplate(templateId: string | null | undefined): Promise<PrintPhase | null> {
  if (!templateId) return null
  const { data } = await createServiceClient()
    .from("protocol_phases")
    .select("name, patient_intro, description, goals, rules, duration_weeks, rehabilitation_protocols(name)")
    .eq("template_id", templateId)
    .limit(1)
  const row = data?.[0]
  if (!row) return null
  const protocol = Array.isArray(row.rehabilitation_protocols) ? row.rehabilitation_protocols[0] : row.rehabilitation_protocols
  return {
    name: row.name,
    protocolName: protocol?.name ?? row.name,
    patient_intro: row.patient_intro,
    description: row.description,
    goals: row.goals,
    rules: row.rules,
    duration_weeks: row.duration_weeks,
  }
}

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://program.paraleczy.pl"

/** Adres pod kodem QR: aplikacja pacjenta albo publiczna strona zestawu z filmami. */
export const patientUrl = (accessCode: string) => `${APP_URL}/p/${accessCode}`
export const sharedSetUrl = (templateId: string) => `${APP_URL}/zestaw/${templateId}`
