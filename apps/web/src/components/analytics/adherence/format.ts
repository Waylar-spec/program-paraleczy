import { ADHERENCE_TZ, adherenceLevel, type DayKey } from "@/lib/analytics/adherence"

/** Odcienie niebieskiego marki na ciemnym panelu: im więcej wykonane, tym jaśniej. */
export const ADHERENCE_RAMP = ["#28498f", "#2d6ae0", "#5c90f2", "#a9c6fb"] as const
export const MISSED_FILL = "#424862"
export const NO_PLAN_FILL = "#1d2135"
export const NAVY = "#5488ee"

export function rampColor(pct: number): string {
  if (pct >= 100) return ADHERENCE_RAMP[3]
  if (pct >= 70) return ADHERENCE_RAMP[2]
  if (pct >= 40) return ADHERENCE_RAMP[1]
  return ADHERENCE_RAMP[0]
}

export function pctTextClass(pct: number | null): string {
  switch (adherenceLevel(pct)) {
    case "good":
      return "text-green-600"
    case "fair":
      return "text-yellow-600"
    case "poor":
      return "text-red-500"
    default:
      return "text-gray-400"
  }
}

export function formatPct(pct: number | null): string {
  return pct === null ? "—" : `${pct}%`
}

function dayDate(day: DayKey): Date {
  return new Date(`${day}T12:00:00Z`)
}

export function formatDay(day: DayKey, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" }): string {
  return dayDate(day).toLocaleDateString("pl-PL", { timeZone: "UTC", ...opts })
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString("pl-PL", {
    timeZone: ADHERENCE_TZ,
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  })
}

export function formatDaysAgo(days: number | null): string {
  if (days === null) return "nigdy"
  if (days === 0) return "dziś"
  if (days === 1) return "wczoraj"
  return `${days} ${plural(days, "dzień", "dni", "dni")} temu`
}

/** Polska odmiana: 1 dzień, 2–4 dni, 5+ dni (z wyjątkami 12–14). */
export function plural(n: number, one: string, few: string, many: string): string {
  if (n === 1) return one
  const d = n % 10
  const t = n % 100
  if (d >= 2 && d <= 4 && (t < 12 || t > 14)) return few
  return many
}

export function formatUnits(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(1).replace(".", ",")
}
