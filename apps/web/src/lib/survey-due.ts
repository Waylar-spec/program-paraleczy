/**
 * Kiedy kwestionariusz jest „do wypełnienia” — jedno miejsce dla aplikacji pacjenta
 * (popup, karta na stronie głównej, lista) i panelu klinicysty.
 *
 * - on_start („Na początku”): dopóki pacjent nie wypełni go ani razu
 * - weekly („Co tydzień”): brak odpowiedzi albo ostatnia starsza niż 7 dni
 * - custom („Indywidualnie”): co `custom_interval_days` dni; bez interwału — jak on_start
 * - on_end („Na końcu”): od 7 dni przed końcem programu, jeśli od tego momentu nie ma odpowiedzi;
 *   program bez daty końca — dopiero gdy zostanie zakończony
 */

export type SurveySchedule = "on_start" | "on_end" | "weekly" | "custom"

const DAY = 24 * 60 * 60 * 1000
const ON_END_WINDOW_DAYS = 7

export function isSurveyDue(
  a: {
    schedule: SurveySchedule
    custom_interval_days?: number | null
    last_response_at: string | null
    program_end_date?: string | null
    program_status?: string | null
  },
  now: Date = new Date()
): boolean {
  const last = a.last_response_at ? new Date(a.last_response_at).getTime() : null
  const t = now.getTime()

  switch (a.schedule) {
    case "on_start":
      return last === null
    case "weekly":
      return last === null || t - last >= 7 * DAY
    case "custom": {
      const days = a.custom_interval_days
      if (!days || days <= 0) return last === null
      return last === null || t - last >= days * DAY
    }
    case "on_end": {
      let windowStart: number | null = null
      if (a.program_end_date) windowStart = new Date(a.program_end_date).getTime() - ON_END_WINDOW_DAYS * DAY
      else if (a.program_status === "completed") windowStart = 0
      if (windowStart === null || t < windowStart) return false
      return last === null || last < windowStart
    }
    default:
      return false
  }
}
