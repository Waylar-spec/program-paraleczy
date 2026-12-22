import { PATIENT_TIME_ZONE, type DayKey } from "@/lib/analytics/patient-progress"

/** Kolory portalu pacjenta — te same co na paraleczy.pl (i w globals.css). */
export const HOME = {
  bg: "#FFFFFF",
  soft: "#F5F5F7",
  line: "#E1E2E8",
  ink: "#1A1A2E",
  accent: "#2D6AE0",
  text2: "#5A5D70",
  text3: "#6C6F81",
  success: "#0F8A5F",
} as const

/** Polska odmiana: 1 ćwiczenie, 2–4 ćwiczenia, 5+ ćwiczeń (12–14 też „ćwiczeń"). */
export function plural(n: number, one: string, few: string, many: string) {
  if (n === 1) return one
  const d = n % 10
  const t = n % 100
  if (d >= 2 && d <= 4 && (t < 12 || t > 14)) return few
  return many
}

export const exercisesWord = (n: number) => plural(n, "ćwiczenie", "ćwiczenia", "ćwiczeń")
export const daysWord = (n: number) => plural(n, "dzień", "dni", "dni")

/** 4.5 → "4,5"; 4 → "4". */
export function formatVas(value: number) {
  return value.toLocaleString("pl-PL", { maximumFractionDigits: 1 })
}

/** "sobota, 19 grudnia" */
export function longDayLabel(day: DayKey) {
  return new Intl.DateTimeFormat("pl-PL", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  }).format(new Date(`${day}T12:00:00Z`))
}

/** "19 gru" */
export function shortDayLabel(day: DayKey) {
  return new Intl.DateTimeFormat("pl-PL", { day: "numeric", month: "short", timeZone: "UTC" })
    .format(new Date(`${day}T12:00:00Z`))
    .replace(".", "")
}

/** Godzina w Polsce (0–23) — do powitania. */
export function localHour(now: Date) {
  return Number(
    new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hourCycle: "h23", timeZone: PATIENT_TIME_ZONE }).format(now),
  )
}

export function greeting(hour: number) {
  if (hour < 5) return "Dobry wieczór"
  if (hour < 12) return "Dzień dobry"
  if (hour < 18) return "Cześć"
  return "Dobry wieczór"
}

export const WEEKDAYS_SHORT = ["Pn", "Wt", "Śr", "Cz", "Pt", "So", "Nd"] as const

/** Programy faz nazywają się „Protokół · Faza 2 — …”. Fazę pokazujemy osobno, więc zdejmujemy ją z nazwy. */
export function nameWithoutPhase(name: string, phase: string | null | undefined): string {
  return (phase && name.replace(phase, "").replace(/[\s·—–-]+$/, "")) || name
}
