/**
 * Raporty — część współdzielona (bez dostępu do bazy, bezpieczna dla komponentów klienckich):
 * typy wierszy, definicje kolumn, sortowanie, formatowanie dat i budowa CSV.
 * Dane liczy `lib/analytics/reports.ts` (tylko serwer).
 */

export const TZ = "Europe/Warsaw"
export const DAY_MS = 24 * 60 * 60 * 1000

const dayFmt = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" })
const timeFmt = new Intl.DateTimeFormat("pl-PL", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hour12: false })
const plDateFmt = new Intl.DateTimeFormat("pl-PL", { timeZone: TZ, day: "2-digit", month: "2-digit", year: "numeric" })

/**
 * Kolumny `timestamp` bez strefy (logged_at, completed_at…) przychodzą jako „2026-12-19T20:45:27”
 * i są zapisane w UTC. `new Date()` czytałby je jako czas lokalny — dopisujemy „Z”.
 */
export function toDate(v: Date | string): Date {
  if (v instanceof Date) return v
  const s = /[T ]\d{2}:\d{2}/.test(v) && !/(Z|[+-]\d{2}(:?\d{2})?)$/.test(v) ? `${v.replace(" ", "T")}Z` : v
  return new Date(s)
}

/** Znormalizowany ISO (z „Z”) — bezpieczny do `new Date()` w dowolnej strefie. */
export function isoUtc(v: string): string {
  return toDate(v).toISOString()
}

/** Dzień kalendarzowy w Polsce jako YYYY-MM-DD (serwer działa w UTC, więc nie bierzemy `slice(0, 10)`). */
export function dayKey(d: Date | string): string {
  return dayFmt.format(toDate(d))
}

/** „2026-12-18 14:05” — czas polski, format, który Excel rozpoznaje jako datę. */
export function dateTimeCsv(iso: string | null | undefined): string {
  if (!iso) return ""
  const d = toDate(iso)
  return `${dayKey(d)} ${timeFmt.format(d)}`
}

/** „18.12.2026” */
export function datePl(iso: string | null | undefined): string {
  if (!iso) return "—"
  return plDateFmt.format(toDate(iso))
}

// ─── Parametry raportu kliniki ────────────────────────────────────────────────

export type ClinicReportKind = "kwestionariusze" | "zaangazowanie" | "bol"

export type ClinicReportParams = {
  /** Okno analizy w dniach (pełne dni, bez dzisiejszego) */
  windowDays: number
  /** Próg niskiego zaangażowania w % */
  adherenceThreshold: number
  /** Próg wysokiego bólu (0–10) */
  painThreshold: number
}

export const WINDOW_OPTIONS = [7, 14, 30, 60] as const
export const ADHERENCE_OPTIONS = [30, 50, 70, 80] as const
export const PAIN_OPTIONS = [5, 6, 7, 8] as const
export const DEFAULT_PARAMS: ClinicReportParams = { windowDays: 14, adherenceThreshold: 50, painThreshold: 7 }

function pick<T extends number>(raw: string | undefined, options: readonly T[], fallback: T): T {
  const n = Number(raw)
  return (options as readonly number[]).includes(n) ? (n as T) : fallback
}

/** Parametry z adresu (?okno=14&prog=50&bol=7) — tylko wartości z list, nic innego nie trafia do zapytań. */
export function parseClinicParams(sp: { okno?: string; prog?: string; bol?: string }): ClinicReportParams {
  return {
    windowDays: pick(sp.okno, WINDOW_OPTIONS, 14),
    adherenceThreshold: pick(sp.prog, ADHERENCE_OPTIONS, 50),
    painThreshold: pick(sp.bol, PAIN_OPTIONS, 7),
  }
}

// ─── Wiersze raportów ─────────────────────────────────────────────────────────

export type UnfilledSurveyRow = {
  assignmentId: string
  patientId: string
  patientName: string
  surveyName: string
  programName: string
  schedule: string
  /** Ile razy kwestionariusz powinien był zostać wypełniony, a nie został */
  missedCount: number
  /** Od kiedy czeka na wypełnienie */
  dueSince: string
  lastResponseAt: string | null
}

export type LowEngagementRow = {
  patientId: string
  patientName: string
  programNames: string
  adherencePct: number
  /** Zrobione dni treningowe w oknie (z częściowym zaliczeniem) */
  done: number
  /** Dni treningowe w planie (ważone częstotliwością) */
  expected: number
  activeDays: number
  windowDays: number
  lastActivityAt: string | null
}

export type HighPainRow = {
  patientId: string
  patientName: string
  avgPain: number
  maxPain: number
  lastPain: number
  lastPainAt: string
  ratings: number
  /** Średnia z drugiej połowy okna minus średnia z pierwszej (dodatnia = ból rośnie) */
  trend: number | null
}

export type ClinicReport = {
  params: ClinicReportParams
  generatedAt: string
  durationMs: number
  surveys: UnfilledSurveyRow[]
  engagement: LowEngagementRow[]
  pain: HighPainRow[]
}

// ─── Kolumny (tabela + CSV) ───────────────────────────────────────────────────

type Cell = string | number | null

export type Column<T> = {
  key: string
  label: string
  /** Wartość do sortowania */
  sort: (r: T) => Cell
  /** Wartość do CSV */
  csv: (r: T) => Cell
  numeric?: boolean
}

export const SURVEY_COLUMNS: Column<UnfilledSurveyRow>[] = [
  { key: "pacjent", label: "Pacjent", sort: (r) => r.patientName, csv: (r) => r.patientName },
  { key: "kwestionariusz", label: "Kwestionariusz", sort: (r) => r.surveyName, csv: (r) => r.surveyName },
  { key: "program", label: "Program", sort: (r) => r.programName, csv: (r) => r.programName },
  { key: "harmonogram", label: "Harmonogram", sort: (r) => r.schedule, csv: (r) => r.schedule },
  { key: "pominiete", label: "Pominięte", sort: (r) => r.missedCount, csv: (r) => r.missedCount, numeric: true },
  { key: "od", label: "Oczekuje od", sort: (r) => r.dueSince, csv: (r) => dayKey(r.dueSince) },
  { key: "ostatnio", label: "Ostatnio wypełniony", sort: (r) => r.lastResponseAt, csv: (r) => (r.lastResponseAt ? dayKey(r.lastResponseAt) : "") },
]

export const ENGAGEMENT_COLUMNS: Column<LowEngagementRow>[] = [
  { key: "pacjent", label: "Pacjent", sort: (r) => r.patientName, csv: (r) => r.patientName },
  { key: "program", label: "Program", sort: (r) => r.programNames, csv: (r) => r.programNames },
  { key: "zaangazowanie", label: "Zaangażowanie %", sort: (r) => r.adherencePct, csv: (r) => r.adherencePct, numeric: true },
  { key: "wykonane", label: "Dni zrobione / w planie", sort: (r) => r.done, csv: (r) => `${r.done}/${r.expected}`, numeric: true },
  { key: "dni", label: "Dni z ćwiczeniami", sort: (r) => r.activeDays, csv: (r) => r.activeDays, numeric: true },
  { key: "aktywnosc", label: "Ostatnia aktywność", sort: (r) => r.lastActivityAt, csv: (r) => dateTimeCsv(r.lastActivityAt) },
]

export const PAIN_COLUMNS: Column<HighPainRow>[] = [
  { key: "pacjent", label: "Pacjent", sort: (r) => r.patientName, csv: (r) => r.patientName },
  { key: "srednia", label: "Średni ból", sort: (r) => r.avgPain, csv: (r) => r.avgPain, numeric: true },
  { key: "max", label: "Maks.", sort: (r) => r.maxPain, csv: (r) => r.maxPain, numeric: true },
  { key: "ostatni", label: "Ostatni", sort: (r) => r.lastPain, csv: (r) => r.lastPain, numeric: true },
  { key: "trend", label: "Trend", sort: (r) => r.trend, csv: (r) => r.trend, numeric: true },
  { key: "oceny", label: "Liczba ocen", sort: (r) => r.ratings, csv: (r) => r.ratings, numeric: true },
  { key: "data", label: "Data ostatniej oceny", sort: (r) => r.lastPainAt, csv: (r) => dateTimeCsv(r.lastPainAt) },
]

export const DEFAULT_SORT: Record<ClinicReportKind, { key: string; dir: SortDir }> = {
  kwestionariusze: { key: "pominiete", dir: "desc" },
  zaangazowanie: { key: "zaangazowanie", dir: "asc" },
  bol: { key: "srednia", dir: "desc" },
}

export type SortDir = "asc" | "desc"

const collator = new Intl.Collator("pl", { sensitivity: "base", numeric: true })

/** Sortowanie po kolumnie; puste wartości zawsze na końcu. */
export function sortRows<T>(rows: T[], columns: Column<T>[], key: string, dir: SortDir): T[] {
  const col = columns.find((c) => c.key === key) ?? columns[0]
  const sign = dir === "asc" ? 1 : -1
  return [...rows].sort((a, b) => {
    const va = col.sort(a)
    const vb = col.sort(b)
    if (va === null && vb === null) return 0
    if (va === null) return 1
    if (vb === null) return -1
    if (typeof va === "number" && typeof vb === "number") return (va - vb) * sign
    return collator.compare(String(va), String(vb)) * sign
  })
}

// ─── CSV ──────────────────────────────────────────────────────────────────────

function csvCell(v: Cell | undefined): string {
  if (v === null || v === undefined) return ""
  // Polski Excel: przecinek dziesiętny
  if (typeof v === "number") return Number.isFinite(v) ? String(v).replace(".", ",") : ""
  let s = String(v)
  // Ochrona przed wstrzyknięciem formuł (notatki pacjentów to tekst wpisany przez nich)
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`
  if (/[;"\r\n]/.test(s) || s !== s.trim()) s = `"${s.replace(/"/g, '""')}"`
  return s
}

/** CSV dla polskiego Excela: UTF-8 z BOM, separator `;`, końce linii CRLF. */
export function toCsv(header: string[], rows: Cell[][]): string {
  const lines = [header.map((h) => csvCell(h)).join(";"), ...rows.map((r) => r.map(csvCell).join(";"))]
  return "﻿" + lines.join("\r\n") + "\r\n"
}

export function rowsToCsv<T>(rows: T[], columns: Column<T>[]): string {
  return toCsv(
    columns.map((c) => c.label),
    rows.map((r) => columns.map((c) => c.csv(r)))
  )
}

/** Nazwa pliku bez polskich znaków i spacji: „Łukasz Żak” → „lukasz-zak”. */
export function fileSlug(s: string): string {
  return (
    s
      .toLowerCase()
      .replace(/ł/g, "l")
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "plik"
  )
}

export const SCHEDULE_LABELS: Record<string, string> = {
  on_start: "Na początku",
  on_end: "Na końcu",
  weekly: "Co tydzień",
  custom: "Indywidualnie",
}

export function scheduleLabel(schedule: string, customDays?: number | null): string {
  if (schedule === "custom" && customDays) return `Co ${customDays} dni`
  return SCHEDULE_LABELS[schedule] ?? schedule
}
