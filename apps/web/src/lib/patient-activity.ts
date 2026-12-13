/**
 * „Nieaktywny” pacjent = od INACTIVE_MONTHS miesięcy nic się u niego nie działo
 * i nie ma trwającego programu. Aktywność to najpóźniejsza z dat:
 * dodanie do Programu, wizyta w kalendarzu Ordo, otwarcie aplikacji, start/koniec programu.
 */
export const INACTIVE_MONTHS = 6

type ActivityPatient = {
  created_at: string
  last_visit_at?: string | null
  last_seen_at: string | null
  patient_programs?: { status: string; start_date: string; end_date: string | null }[] | null
}

export function inactiveCutoff(now = new Date()) {
  const d = new Date(now)
  d.setMonth(d.getMonth() - INACTIVE_MONTHS)
  return d
}

export function hasRunningProgram(p: ActivityPatient, now = new Date()) {
  return (p.patient_programs ?? []).some(
    (pr) => pr.status === "active" && (!pr.end_date || new Date(pr.end_date) > now)
  )
}

export function lastActivity(p: ActivityPatient): Date {
  const dates = [p.created_at, p.last_visit_at, p.last_seen_at]
  for (const pr of p.patient_programs ?? []) dates.push(pr.start_date, pr.end_date)
  const times = dates.filter(Boolean).map((d) => new Date(d as string).getTime()).filter((t) => !isNaN(t))
  return new Date(Math.max(...times))
}

export function isInactive(p: ActivityPatient, now = new Date()) {
  return !hasRunningProgram(p, now) && lastActivity(p) < inactiveCutoff(now)
}
