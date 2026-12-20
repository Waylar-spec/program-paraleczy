// Formatowanie dat i liczb dla widoków postępu protokołu (bez zależności serwerowych).

const shortFmt = new Intl.DateTimeFormat("pl-PL", { day: "numeric", month: "short", timeZone: "UTC" })
const longFmt = new Intl.DateTimeFormat("pl-PL", { day: "numeric", month: "long", timeZone: "UTC" })
const fullFmt = new Intl.DateTimeFormat("pl-PL", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })

function toDate(day: string) {
  return new Date(`${day.slice(0, 10)}T00:00:00Z`)
}

/** „12 sty” */
export function fmtDay(day: string | null | undefined) {
  return day ? shortFmt.format(toDate(day)).replace(".", "") : "—"
}

/** „12 stycznia” */
export function fmtDayLong(day: string | null | undefined) {
  return day ? longFmt.format(toDate(day)) : "—"
}

/** „12 sty 2027” */
export function fmtDayFull(day: string | null | undefined) {
  return day ? fullFmt.format(toDate(day)).replace(".", "") : "—"
}

export function fmtRange(from: string | null | undefined, to: string | null | undefined) {
  if (!from) return "—"
  return to ? `${fmtDay(from)} – ${fmtDay(to)}` : `od ${fmtDay(from)}`
}

export function plural(n: number, one: string, few: string, many: string) {
  if (n === 1) return one
  const d = n % 10
  const t = n % 100
  return d >= 2 && d <= 4 && (t < 10 || t >= 20) ? few : many
}

export function weeks(n: number) {
  return `${n} ${plural(n, "tydzień", "tygodnie", "tygodni")}`
}

export function days(n: number) {
  return `${n} ${plural(n, "dzień", "dni", "dni")}`
}

/** Liczba dni od `from` do `to` (dni kalendarzowe „YYYY-MM-DD”). */
export function daysBetween(from: string, to: string) {
  return Math.round((toDate(to).getTime() - toDate(from).getTime()) / 86_400_000)
}
