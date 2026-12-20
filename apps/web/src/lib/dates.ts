/**
 * Daty w strefie pacjentów (Polska). Serwer na Vercelu działa w UTC, więc
 * `new Date().toISOString().split("T")[0]` między 00:00 a 01:00/02:00 czasu
 * polskiego zwraca jeszcze wczorajszą datę.
 *
 * Kolumny typu `timestamp without time zone` (np. patient_exercise_logs.logged_at)
 * trzymają czas UTC bez oznaczenia strefy.
 */
export const APP_TIME_ZONE = "Europe/Warsaw"

const dateFmt = new Intl.DateTimeFormat("en-CA", {
  timeZone: APP_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
})

/** Data kalendarzowa w Polsce, format YYYY-MM-DD. */
export function warsawDate(d: Date = new Date()): string {
  return dateFmt.format(d)
}

/** Przesunięcie Europe/Warsaw względem UTC w danej chwili, w minutach (60 albo 120). */
function warsawOffsetMinutes(d: Date): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: APP_TIME_ZONE,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(d)
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value)
  const asUtc = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"), get("second"))
  return Math.round((asUtc - Math.floor(d.getTime() / 1000) * 1000) / 60000)
}

/**
 * Początek dzisiejszego dnia w Polsce jako czas UTC bez strefy
 * ("YYYY-MM-DDTHH:MM:SS") — do porównań z kolumnami `timestamp without time zone`.
 */
export function warsawDayStartUtc(d: Date = new Date()): string {
  const [y, m, day] = warsawDate(d).split("-").map(Number)
  const midnightGuess = new Date(Date.UTC(y, m - 1, day))
  const start = new Date(midnightGuess.getTime() - warsawOffsetMinutes(midnightGuess) * 60000)
  return start.toISOString().slice(0, 19)
}

/** Data w Polsce dla znacznika z kolumny `timestamp without time zone` (UTC bez strefy). */
export function warsawDateOfUtcTimestamp(ts: string): string {
  const iso = /[zZ]|[+-]\d\d:?\d\d$/.test(ts) ? ts : `${ts.replace(" ", "T")}Z`
  const d = new Date(iso)
  return isNaN(d.getTime()) ? ts.slice(0, 10) : warsawDate(d)
}
