/**
 * Postęp pacjenta w protokole wielofazowym (wyróżnik #1 produktu).
 *
 * Moduł robi trzy rzeczy:
 *  1. Czyta tekst zasad fazy i wyciąga z niego „KRYTERIA PRZEJŚCIA” (lista punktów,
 *     a przy punktach o bólu — próg, np. „ból spoczynkowy ≤ 2/10”).
 *  2. Odtwarza oś czasu faz: daty planowane vs rzeczywiste, dzień/tydzień fazy,
 *     a dla każdej fazy zaangażowanie (adherence) i ból z logów ćwiczeń.
 *  3. Ocenia gotowość do następnej fazy („Gotowy do następnej fazy”) z danych —
 *     to tylko podpowiedź dla klinicysty, nic nie przesuwa pacjenta samo.
 *
 * Skąd rzeczywiste daty faz: od teraz zapisuje je tabela patient_protocol_phase_events
 * (jeśli istnieje). Dla wcześniejszych przejść korzystamy z patient_programs — każda
 * zmiana fazy tworzy program z szablonu fazy z datą startu = dzień przejścia.
 *
 * Definicje:
 *  - adherence = odsetek wykonanych ćwiczeń: unikalne pary (ćwiczenie, dzień) z logów
 *    / (liczba ćwiczeń w programie fazy × liczba dni), max 100%. Program fazy zakładamy
 *    codzienny — tak działa „Dziś zrobione” w aplikacji pacjenta.
 *  - ból = pain_after z logów ćwiczeń (0–10), czyli ocena pacjenta po sesji.
 *
 * Tylko dla kodu serwerowego (używa klienta service-role). Autoryzację robi wywołujący.
 */

import { createServiceClient } from "@/lib/supabase/service"

// ─── Progi oceny gotowości ────────────────────────────────────────────────────

export const READINESS_ADHERENCE_MIN = 70
export const READINESS_ADHERENCE_WARN = 50
/** Gdy faza nie ma w kryteriach progu bólu, używamy ogólnego progu bólu po sesji. */
export const READINESS_DEFAULT_PAIN_MAX = 3
export const READINESS_WINDOW_DAYS = 7

// ─── Typy ─────────────────────────────────────────────────────────────────────

export type CheckStatus = "met" | "warn" | "not_met" | "unknown" | "manual"

export type ParsedCriterion = {
  text: string
  /** Próg bólu z tekstu (np. 2 dla „≤ 2/10”), jeśli punkt dotyczy bólu z liczbą. */
  painMax?: number
  /** true dla „< 2/10” (ostra nierówność). */
  painStrict?: boolean
}

export type PhaseRulesSplit = {
  /** Zasady fazy bez sekcji kryteriów. */
  rules: string | null
  /** Nagłówek sekcji, np. „Kryteria przejścia do Fazy 2”. */
  criteriaTitle: string | null
  criteria: ParsedCriterion[]
}

export type ReadinessCheck = {
  key: string
  label: string
  status: CheckStatus
  /** Krótki opis danych, np. „82% · ostatnie 7 dni”. */
  detail?: string
  /** true = punkt z tekstu kryteriów fazy, false = automatyczna kontrola z danych. */
  fromCriteria: boolean
}

export type ReadinessLevel = "ready" | "almost" | "not_ready" | "not_started" | "completed"

export type PhaseReadiness = {
  level: ReadinessLevel
  /** Czy to ostatnia faza (gotowość = gotowość do zakończenia protokołu). */
  isFinalPhase: boolean
  label: string
  checks: ReadinessCheck[]
}

export type PainStats = { avg: number | null; max: number | null; count: number }

export type PhaseStatus = "done" | "current" | "upcoming" | "skipped"

export type PhaseProgress = {
  id: string
  order: number
  index: number
  name: string
  durationWeeks: number
  templateId: string | null
  status: PhaseStatus
  plannedStart: string | null
  plannedEnd: string | null
  actualStart: string | null
  /** Dzień zakończenia (włącznie) — dla fazy zakończonej. */
  actualEnd: string | null
  /** Prognoza startu dla faz przyszłych (od rzeczywistego startu fazy bieżącej). */
  forecastStart: string | null
  /** Liczba dni spędzonych w fazie (bieżąca: do dziś włącznie). */
  daysSpent: number | null
  programId: string | null
  itemsCount: number
  adherencePct: number | null
  activeDays: number
  pain: PainStats
  rules: PhaseRulesSplit
}

export type ProtocolProgress = {
  patientProtocolId: string
  patientId: string
  practitionerId: string
  protocolId: string
  protocolName: string
  customName: string | null
  bodyPart: string | null
  status: string
  startDate: string
  today: string
  totalWeeks: number
  /** Tydzień całego protokołu (od 1); ujemny/0 = start w przyszłości. */
  protocolWeek: number
  currentIndex: number
  phases: PhaseProgress[]
  current: {
    phase: PhaseProgress
    /** Dzień fazy liczony od 1. */
    day: number
    week: number
    plannedDays: number
    /** Ile dni dłużej niż planowano (0 jeśli w planie). */
    overdueDays: number
    adherence7: number | null
    pain7: PainStats
    activeDays7: number
  } | null
  next: PhaseProgress | null
  readiness: PhaseReadiness
}

// ─── Daty (dni kalendarzowe w strefie Europe/Warsaw) ─────────────────────────

const DAY_MS = 86_400_000
const warsawFmt = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Europe/Warsaw",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
})

/** Timestamp z bazy (często bez strefy = UTC) → „YYYY-MM-DD” w czasie polskim. */
export function warsawDay(ts: string | Date): string {
  const d = typeof ts === "string" ? new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(ts) ? ts : `${ts.replace(" ", "T")}Z`) : ts
  return warsawFmt.format(d)
}

/** Kolumny typu „data” (start_date) zapisywane są jako północ — bierzemy samą datę. */
function dateOnly(ts: string): string {
  return ts.slice(0, 10)
}

function dayNum(day: string): number {
  const [y, m, d] = day.split("-").map(Number)
  return Math.round(Date.UTC(y, m - 1, d) / DAY_MS)
}

export function addDays(day: string, n: number): string {
  return new Date((dayNum(day) + n) * DAY_MS).toISOString().slice(0, 10)
}

export function diffDays(a: string, b: string): number {
  return dayNum(a) - dayNum(b)
}

function tsMs(ts: string): number {
  return new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(ts) ? ts : `${ts.replace(" ", "T")}Z`).getTime()
}

// ─── Kryteria przejścia z tekstu ──────────────────────────────────────────────

const CRITERIA_HEADING = /kryteri(?:a|um)\b[^:\n]*:?/i
const NEXT_SECTION = /^[A-ZĄĆĘŁŃÓŚŹŻ][A-ZĄĆĘŁŃÓŚŹŻ /]{3,}:/

function parsePain(text: string): Pick<ParsedCriterion, "painMax" | "painStrict"> {
  if (!/b[oó]l|bez?bolesn/i.test(text)) return {}
  // „bez bólu > 3/10”, „bez bólu powyżej 3/10” → ból ≤ 3
  const above = text.match(/bez\s+b[oó]lu\s*(?:>|powyżej)\s*(\d+(?:[.,]\d+)?)\s*\/\s*10/i)
  if (above) return { painMax: Number(above[1].replace(",", ".")) }
  // „≤ 2/10”, „<= 2/10”, „< 2/10”, „max 3/10”, „do 3/10”
  const m = text.match(/(≤|<=|<|max\.?|maks\.?|do)\s*(\d+(?:[.,]\d+)?)\s*\/\s*10/i)
  if (m) return { painMax: Number(m[2].replace(",", ".")), painStrict: m[1] === "<" }
  return {}
}

/**
 * Dzieli tekst zasad fazy na właściwe zasady i listę kryteriów przejścia.
 * Obsługuje formaty z bazy: „KRYTERIA PRZEJŚCIA: a · b · c”, listy z „•”,
 * listy z „✓” na końcu oraz „Kryteria zakończenia protokołu”.
 */
export function splitPhaseRules(rules: string | null | undefined): PhaseRulesSplit {
  const text = (rules ?? "").trim()
  if (!text) return { rules: null, criteriaTitle: null, criteria: [] }
  const m = CRITERIA_HEADING.exec(text)
  if (!m) return { rules: text, criteriaTitle: null, criteria: [] }

  const before = text.slice(0, m.index).trim()
  const title = m[0].replace(/:\s*$/, "").trim()
  const body = text.slice(m.index + m[0].length)

  const criteria: ParsedCriterion[] = []
  for (const line of body.split("\n")) {
    if (NEXT_SECTION.test(line.trim())) break
    for (const raw of line.split(/[·•]/)) {
      const item = raw.replace(/^[\s\-–—*]+/, "").replace(/[\s✓✔]+$/, "").trim()
      if (item) criteria.push({ text: item.charAt(0).toUpperCase() + item.slice(1), ...parsePain(item) })
    }
  }
  return {
    rules: before || null,
    criteriaTitle: title.charAt(0).toUpperCase() + title.slice(1).toLowerCase(),
    criteria,
  }
}

/** Kryteria szukamy w zasadach, a gdy ich tam nie ma — w opisie fazy. */
export function phaseCriteria(phase: { rules?: string | null; description?: string | null }): PhaseRulesSplit {
  const fromRules = splitPhaseRules(phase.rules)
  if (fromRules.criteria.length || !phase.description) return fromRules
  const fromDesc = splitPhaseRules(phase.description)
  return fromDesc.criteria.length
    ? { rules: fromRules.rules, criteriaTitle: fromDesc.criteriaTitle, criteria: fromDesc.criteria }
    : fromRules
}

// ─── Surowe dane wejściowe ────────────────────────────────────────────────────

export type RawPhase = {
  id: string
  order: number
  name: string
  duration_weeks: number
  template_id: string | null
  rules?: string | null
  description?: string | null
}

export type RawPatientProtocol = {
  id: string
  patient_id: string
  practitioner_id: string
  protocol_id: string
  current_phase_id: string | null
  start_date: string
  status: string
  created_at: string
  custom_name?: string | null
  protocol: { name: string; body_part: string | null; phases: RawPhase[] } | null
}

export type RawProgram = {
  id: string
  patient_id: string
  template_id: string | null
  start_date: string
  end_date: string | null
  created_at: string
  itemsCount: number
  sessions_per_week?: number | null
}

export type RawLog = {
  program_id: string
  program_item_id: string | null
  logged_at: string
  pain_after: number | null
}

export type RawPhaseEvent = {
  patient_protocol_id: string
  phase_id: string | null
  event_type: "assigned" | "advanced" | "moved" | "completed"
  occurred_at: string
}

// ─── Obliczenia (czyste funkcje) ──────────────────────────────────────────────

function painStats(values: number[]): PainStats {
  if (!values.length) return { avg: null, max: null, count: 0 }
  const avg = Math.round((values.reduce((s, v) => s + v, 0) / values.length) * 10) / 10
  return { avg, max: Math.max(...values), count: values.length }
}

type WindowStats = { adherencePct: number | null; activeDays: number; pain: PainStats }

/** Faza 2 i utrzymanie są 2–3× w tygodniu: plan dnia = częstotliwość / 7 (codziennie = 1). */
function windowStats(logs: RawLog[], itemsCount: number, from: string, to: string, sessionsPerWeek?: number | null): WindowStats {
  const days = diffDays(to, from) + 1
  if (days <= 0) return { adherencePct: null, activeDays: 0, pain: painStats([]) }
  const inWin = logs.filter((l) => {
    const d = warsawDay(l.logged_at)
    return d >= from && d <= to
  })
  const pairs = new Set(inWin.map((l) => `${l.program_item_id ?? "?"}|${warsawDay(l.logged_at)}`))
  const activeDays = new Set(inWin.map((l) => warsawDay(l.logged_at))).size
  const share = sessionsPerWeek && sessionsPerWeek >= 1 && sessionsPerWeek <= 7 ? sessionsPerWeek / 7 : 1
  const adherencePct = itemsCount > 0 ? Math.min(100, Math.round((pairs.size / (itemsCount * days * share)) * 100)) : null
  const pains = inWin.map((l) => l.pain_after).filter((v): v is number => v !== null && v !== undefined)
  return { adherencePct, activeDays, pain: painStats(pains) }
}

function weeksLabel(n: number) {
  return n === 1 ? "tydzień" : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? "tygodnie" : "tygodni"
}

function evaluatePain(c: ParsedCriterion, pain: PainStats): { status: CheckStatus; detail: string } {
  if (!pain.count || pain.avg === null || pain.max === null) {
    return { status: "unknown", detail: "brak ocen bólu z ostatnich 7 dni" }
  }
  const limit = c.painMax as number
  const ok = (v: number) => (c.painStrict ? v < limit : v <= limit)
  const detail = `po sesjach: śr. ${pain.avg}/10, maks. ${pain.max}/10 (${pain.count} ocen, 7 dni)`
  if (ok(pain.max)) return { status: "met", detail }
  if (ok(pain.avg)) return { status: "warn", detail }
  return { status: "not_met", detail }
}

/**
 * Ocena gotowości bieżącej fazy. Kontrole automatyczne (czas, adherence, ból) decydują
 * o poziomie; pozostałe punkty kryteriów są „do oceny w gabinecie”.
 */
export function evaluatePhaseReadiness(p: {
  status: string
  isFinalPhase: boolean
  started: boolean
  day: number
  plannedDays: number
  adherence7: number | null
  pain7: PainStats
  activeDays7: number
  criteria: ParsedCriterion[]
  windowDays: number
}): PhaseReadiness {
  if (p.status === "completed") {
    return { level: "completed", isFinalPhase: true, label: "Protokół zakończony", checks: [] }
  }
  if (!p.started) {
    return { level: "not_started", isFinalPhase: p.isFinalPhase, label: "Protokół jeszcze się nie zaczął", checks: [] }
  }

  const checks: ReadinessCheck[] = []

  const timeMet = p.day >= p.plannedDays
  checks.push({
    key: "time",
    label: `Zaplanowany czas fazy (${p.plannedDays / 7} ${weeksLabel(p.plannedDays / 7)})`,
    status: timeMet ? "met" : "not_met",
    detail: timeMet
      ? p.day > p.plannedDays ? `dzień ${p.day} — ${p.day - p.plannedDays} dni ponad plan` : `dzień ${p.day} z ${p.plannedDays}`
      : `dzień ${p.day} z ${p.plannedDays} — zostało ${p.plannedDays - p.day} dni`,
    fromCriteria: false,
  })

  const adherenceStatus: CheckStatus =
    p.adherence7 === null ? "unknown"
    : p.adherence7 >= READINESS_ADHERENCE_MIN ? "met"
    : p.adherence7 >= READINESS_ADHERENCE_WARN ? "warn"
    : "not_met"
  checks.push({
    key: "adherence",
    label: `Wykonane ćwiczenia ≥ ${READINESS_ADHERENCE_MIN}%`,
    status: adherenceStatus,
    detail: p.adherence7 === null
      ? "faza bez programu ćwiczeń"
      : `${p.adherence7}% · ${p.activeDays7}/${p.windowDays} dni z ćwiczeniami (ostatnie ${p.windowDays} dni)`,
    fromCriteria: false,
  })

  const painCriteria = p.criteria.filter((c) => c.painMax !== undefined)
  if (!painCriteria.length) {
    const r = evaluatePain({ text: "", painMax: READINESS_DEFAULT_PAIN_MAX }, p.pain7)
    checks.push({
      key: "pain",
      label: `Ból po ćwiczeniach ≤ ${READINESS_DEFAULT_PAIN_MAX}/10`,
      status: r.status,
      detail: r.detail,
      fromCriteria: false,
    })
  }

  p.criteria.forEach((c, i) => {
    if (c.painMax !== undefined) {
      const r = evaluatePain(c, p.pain7)
      checks.push({ key: `criterion-${i}`, label: c.text, status: r.status, detail: r.detail, fromCriteria: true })
    } else {
      checks.push({ key: `criterion-${i}`, label: c.text, status: "manual", detail: "do oceny w gabinecie", fromCriteria: true })
    }
  })

  const dataChecks = checks.filter((c) => c.key !== "time" && c.status !== "manual")
  const blocking = dataChecks.some((c) => c.status === "not_met" || c.status === "warn")
  const hasData = dataChecks.some((c) => c.status === "met")

  let level: ReadinessLevel
  if (timeMet && !blocking && hasData) level = "ready"
  else if (!dataChecks.some((c) => c.status === "not_met") && p.day >= Math.ceil(p.plannedDays * 0.8)) level = "almost"
  else level = "not_ready"

  const label =
    level === "ready"
      ? p.isFinalPhase ? "Gotowy do zakończenia protokołu" : "Gotowy do następnej fazy"
      : level === "almost"
      ? p.isFinalPhase ? "Blisko zakończenia protokołu" : "Blisko następnej fazy"
      : "W trakcie fazy"

  return { level, isFinalPhase: p.isFinalPhase, label, checks }
}

export function isReadyForNextPhase(r: Pick<PhaseReadiness, "level">): boolean {
  return r.level === "ready"
}

/** Składa pełny obraz postępu jednego protokołu pacjenta z surowych danych. */
export function computeProtocolProgress(input: {
  pp: RawPatientProtocol
  programs: RawProgram[]
  logs: RawLog[]
  events: RawPhaseEvent[]
  today?: string
}): ProtocolProgress {
  const { pp } = input
  const today = input.today ?? warsawDay(new Date())
  const phasesRaw = [...(pp.protocol?.phases ?? [])].sort((a, b) => a.order - b.order)
  const startDate = dateOnly(pp.start_date)
  const isCompleted = pp.status === "completed"
  const currentIndex = phasesRaw.findIndex((ph) => ph.id === pp.current_phase_id)

  // Programy tego pacjenta utworzone dla tego przypisania (z tolerancją kilku minut)
  const ppCreated = tsMs(pp.created_at) - 5 * 60_000
  const programs = input.programs
    .filter((pr) => pr.patient_id === pp.patient_id && tsMs(pr.created_at) >= ppCreated)
    .sort((a, b) => tsMs(a.created_at) - tsMs(b.created_at))
  const programForPhase = (ph: RawPhase) =>
    ph.template_id ? [...programs].reverse().find((pr) => pr.template_id === ph.template_id) ?? null : null

  const events = input.events
    .filter((e) => e.patient_protocol_id === pp.id)
    .sort((a, b) => tsMs(a.occurred_at) - tsMs(b.occurred_at))
  const lastEnterEvent = (phaseId: string) =>
    [...events].reverse().find((e) => e.phase_id === phaseId && e.event_type !== "completed") ?? null

  // Faza startowa: z historii, inaczej najwcześniejsza faza z programem, inaczej bieżąca
  const assigned = events.find((e) => e.event_type === "assigned" && e.phase_id)
  let startIdx = assigned ? phasesRaw.findIndex((ph) => ph.id === assigned.phase_id) : -1
  if (startIdx < 0) {
    const withProgram = phasesRaw.findIndex((ph) => programForPhase(ph) !== null)
    const candidates = [withProgram, currentIndex].filter((i) => i >= 0)
    startIdx = candidates.length ? Math.min(...candidates) : 0
  }

  const reachedLimit = isCompleted ? phasesRaw.length - 1 : currentIndex

  // Rzeczywiste starty
  const actualStarts: (string | null)[] = phasesRaw.map((ph, i) => {
    if (i < startIdx || i > reachedLimit) return null
    const ev = lastEnterEvent(ph.id)
    if (ev) return warsawDay(ev.occurred_at)
    const prog = programForPhase(ph)
    if (prog) return dateOnly(prog.start_date)
    if (i === startIdx) return startDate
    return null
  })

  // Daty planowane — od fazy startowej, kolejno po czasie trwania
  const plannedStarts: (string | null)[] = phasesRaw.map(() => null)
  let cursor = startDate
  for (let i = startIdx; i < phasesRaw.length; i++) {
    plannedStarts[i] = cursor
    cursor = addDays(cursor, phasesRaw[i].duration_weeks * 7)
  }

  // Prognoza dla faz przyszłych — od rzeczywistego startu fazy bieżącej
  const forecastStarts: (string | null)[] = phasesRaw.map(() => null)
  if (!isCompleted && currentIndex >= 0) {
    let f = addDays(actualStarts[currentIndex] ?? plannedStarts[currentIndex] ?? startDate, phasesRaw[currentIndex].duration_weeks * 7)
    for (let i = currentIndex + 1; i < phasesRaw.length; i++) {
      forecastStarts[i] = f
      f = addDays(f, phasesRaw[i].duration_weeks * 7)
    }
  }

  const completedEvent = [...events].reverse().find((e) => e.event_type === "completed")

  const phases: PhaseProgress[] = phasesRaw.map((ph, i) => {
    let status: PhaseStatus
    if (i < startIdx) status = "skipped"
    else if (isCompleted) status = actualStarts[i] ? "done" : "skipped"
    else if (i < currentIndex) status = actualStarts[i] ? "done" : "skipped"
    else if (i === currentIndex) status = "current"
    else status = "upcoming"

    const actualStart = status === "done" || status === "current" ? actualStarts[i] : null

    let actualEnd: string | null = null
    if (status === "done" && actualStart) {
      const nextStart = actualStarts.slice(i + 1).find((s): s is string => !!s && s >= actualStart)
      if (nextStart) actualEnd = addDays(nextStart, -1) < actualStart ? actualStart : addDays(nextStart, -1)
      else if (completedEvent) actualEnd = warsawDay(completedEvent.occurred_at)
    }

    const windowEnd = status === "current" ? today : actualEnd
    const prog = status === "done" || status === "current" ? programForPhase(ph) : null
    const stats = actualStart && windowEnd && windowEnd >= actualStart && prog
      ? windowStats(input.logs.filter((l) => l.program_id === prog.id), prog.itemsCount, actualStart, windowEnd, prog.sessions_per_week)
      : { adherencePct: null, activeDays: 0, pain: painStats([]) }

    const plannedStart = plannedStarts[i]
    return {
      id: ph.id,
      order: ph.order,
      index: i,
      name: ph.name,
      durationWeeks: ph.duration_weeks,
      templateId: ph.template_id,
      status,
      plannedStart,
      plannedEnd: plannedStart ? addDays(plannedStart, ph.duration_weeks * 7 - 1) : null,
      actualStart,
      actualEnd,
      forecastStart: forecastStarts[i],
      daysSpent: actualStart && windowEnd && windowEnd >= actualStart ? diffDays(windowEnd, actualStart) + 1 : null,
      programId: prog?.id ?? null,
      itemsCount: prog?.itemsCount ?? 0,
      adherencePct: stats.adherencePct,
      activeDays: stats.activeDays,
      pain: stats.pain,
      rules: phaseCriteria(ph),
    }
  })

  const currentPhase = !isCompleted && currentIndex >= 0 ? phases[currentIndex] : null
  const started = today >= startDate
  let current: ProtocolProgress["current"] = null
  if (currentPhase) {
    const start = currentPhase.actualStart ?? currentPhase.plannedStart ?? startDate
    const day = Math.max(1, diffDays(today, start) + 1)
    const plannedDays = currentPhase.durationWeeks * 7
    const winFrom = [addDays(today, -(READINESS_WINDOW_DAYS - 1)), start].sort().at(-1) as string
    const prog = currentPhase.programId ? programs.find((pr) => pr.id === currentPhase.programId) : null
    const w = prog && today >= start
      ? windowStats(input.logs.filter((l) => l.program_id === prog.id), prog.itemsCount, winFrom, today, prog.sessions_per_week)
      : { adherencePct: null, activeDays: 0, pain: painStats([]) }
    current = {
      phase: currentPhase,
      day,
      week: Math.floor((day - 1) / 7) + 1,
      plannedDays,
      overdueDays: Math.max(0, day - plannedDays),
      adherence7: w.adherencePct,
      pain7: w.pain,
      activeDays7: w.activeDays,
    }
  }

  const readiness = evaluatePhaseReadiness({
    status: pp.status,
    isFinalPhase: currentIndex === phasesRaw.length - 1,
    started: started && !!current && today >= (current.phase.actualStart ?? startDate),
    day: current?.day ?? 0,
    plannedDays: current?.plannedDays ?? 0,
    adherence7: current?.adherence7 ?? null,
    pain7: current?.pain7 ?? painStats([]),
    activeDays7: current?.activeDays7 ?? 0,
    criteria: currentPhase?.rules.criteria ?? [],
    windowDays: current ? Math.min(READINESS_WINDOW_DAYS, current.day) : READINESS_WINDOW_DAYS,
  })

  const totalWeeks = phasesRaw.slice(startIdx).reduce((s, ph) => s + ph.duration_weeks, 0)
  const elapsed = diffDays(today, startDate)

  return {
    patientProtocolId: pp.id,
    patientId: pp.patient_id,
    practitionerId: pp.practitioner_id,
    protocolId: pp.protocol_id,
    protocolName: pp.protocol?.name ?? "Protokół",
    customName: pp.custom_name ?? null,
    bodyPart: pp.protocol?.body_part ?? null,
    status: pp.status,
    startDate,
    today,
    totalWeeks,
    protocolWeek: elapsed >= 0 ? Math.floor(elapsed / 7) + 1 : Math.floor(elapsed / 7),
    currentIndex,
    phases,
    current,
    next: currentPhase && currentIndex + 1 < phases.length ? phases[currentIndex + 1] : null,
    readiness,
  }
}

// ─── Wczytywanie danych ───────────────────────────────────────────────────────

type ServiceClient = ReturnType<typeof createServiceClient>

const PP_SELECT = `
  id, patient_id, practitioner_id, protocol_id, current_phase_id, start_date, status, created_at, custom_name,
  rehabilitation_protocols(id, name, body_part,
    protocol_phases(id, order, name, duration_weeks, template_id, rules, description)
  )
`

function chunk<T>(arr: T[], size: number): T[][] {
  const out: T[][] = []
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size))
  return out
}

/** PostgREST zwraca max 1000 wierszy — dociągamy stronami. */
async function fetchAllPages<T>(
  build: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>,
): Promise<T[]> {
  const out: T[] = []
  const size = 1000
  for (let from = 0; ; from += size) {
    const { data, error } = await build(from, from + size - 1)
    if (error || !data) break
    out.push(...data)
    if (data.length < size) break
  }
  return out
}

type PpRow = {
  id: string
  patient_id: string
  practitioner_id: string
  protocol_id: string
  current_phase_id: string | null
  start_date: string
  status: string
  created_at: string
  custom_name: string | null
  rehabilitation_protocols:
    | { name: string; body_part: string | null; protocol_phases: RawPhase[] }
    | { name: string; body_part: string | null; protocol_phases: RawPhase[] }[]
    | null
}

function toRawPp(row: PpRow): RawPatientProtocol {
  const proto = Array.isArray(row.rehabilitation_protocols) ? row.rehabilitation_protocols[0] : row.rehabilitation_protocols
  return {
    ...row,
    protocol: proto ? { name: proto.name, body_part: proto.body_part, phases: proto.protocol_phases ?? [] } : null,
  }
}

async function loadForRows(sb: ServiceClient, rows: RawPatientProtocol[], opts: { logsSinceDays?: number }) {
  if (!rows.length) return []
  const patientIds = [...new Set(rows.map((r) => r.patient_id))]
  const ppIds = rows.map((r) => r.id)

  const programs: RawProgram[] = []
  for (const ids of chunk(patientIds, 100)) {
    const data = await fetchAllPages<{
      id: string; patient_id: string; template_id: string | null; start_date: string; end_date: string | null
      created_at: string; patient_program_items: { id: string }[] | null
    }>((from, to) =>
      sb.from("patient_programs")
        .select("id, patient_id, template_id, start_date, end_date, created_at, sessions_per_week, patient_program_items(id)")
        .in("patient_id", ids)
        .order("created_at", { ascending: true })
        .range(from, to),
    )
    for (const p of data) programs.push({ ...p, itemsCount: p.patient_program_items?.length ?? 0 })
  }

  // Logi tylko dla programów z szablonów faz tych protokołów
  const phaseTemplates = new Set(rows.flatMap((r) => (r.protocol?.phases ?? []).map((ph) => ph.template_id).filter(Boolean)))
  const programIds = programs.filter((p) => p.template_id && phaseTemplates.has(p.template_id)).map((p) => p.id)
  const sinceIso = opts.logsSinceDays
    ? new Date(Date.now() - (opts.logsSinceDays + 1) * DAY_MS).toISOString()
    : new Date(Math.min(...rows.map((r) => tsMs(r.created_at))) - DAY_MS).toISOString()
  const logs: RawLog[] = []
  for (const ids of chunk(programIds, 100)) {
    const data = await fetchAllPages<RawLog>((from, to) =>
      sb.from("patient_exercise_logs")
        .select("program_id, program_item_id, logged_at, pain_after")
        .in("program_id", ids)
        .gte("logged_at", sinceIso)
        .order("logged_at", { ascending: true })
        .range(from, to),
    )
    logs.push(...data)
  }

  // Historia faz — tabela może jeszcze nie istnieć (migracja), wtedy działamy bez niej
  const events: RawPhaseEvent[] = []
  for (const ids of chunk(ppIds, 100)) {
    const { data, error } = await sb
      .from("patient_protocol_phase_events")
      .select("patient_protocol_id, phase_id, event_type, occurred_at")
      .in("patient_protocol_id", ids)
    if (error) break
    events.push(...((data ?? []) as RawPhaseEvent[]))
  }

  const today = warsawDay(new Date())
  return rows.map((pp) =>
    computeProtocolProgress({
      pp,
      programs: programs.filter((p) => p.patient_id === pp.patient_id),
      logs,
      events,
      today,
    }),
  )
}

/** Postęp wskazanych protokołów pacjentów (np. wszystkie protokoły jednego pacjenta). */
export async function loadProtocolProgress(patientProtocolIds: string[]): Promise<ProtocolProgress[]> {
  if (!patientProtocolIds.length) return []
  const sb = createServiceClient()
  const rows: RawPatientProtocol[] = []
  for (const ids of chunk(patientProtocolIds, 100)) {
    const { data } = await sb.from("patient_protocols").select(PP_SELECT).in("id", ids)
    rows.push(...((data ?? []) as unknown as PpRow[]).map(toRawPp))
  }
  const byId = new Map((await loadForRows(sb, rows, {})).map((p) => [p.patientProtocolId, p]))
  return patientProtocolIds.map((id) => byId.get(id)).filter((p): p is ProtocolProgress => !!p)
}

export type ReadyForNextPhaseSignal = {
  patientId: string
  patientProtocolId: string
  protocolName: string
  phaseName: string
  phaseIndex: number
  totalPhases: number
  isFinalPhase: boolean
  level: ReadinessLevel
  label: string
  day: number
  plannedDays: number
  adherence7: number | null
  painAvg7: number | null
}

/**
 * Sygnał „Gotowy do następnej fazy” dla dashboardu: aktywne protokoły klinicysty,
 * których bieżąca faza spełnia kontrole z danych (czas fazy, adherence, ból).
 * Domyślnie tylko poziom „ready”; `includeAlmost` dokłada „blisko”.
 * Wywołujący odpowiada za to, że practitionerId to zalogowany klinicysta.
 */
export async function getReadyForNextPhase(
  practitionerId: string,
  opts: { includeAlmost?: boolean } = {},
): Promise<ReadyForNextPhaseSignal[]> {
  const sb = createServiceClient()
  const rows = await fetchAllPages<PpRow>((from, to) =>
    sb.from("patient_protocols")
      .select(PP_SELECT)
      .eq("practitioner_id", practitionerId)
      .eq("status", "active")
      .order("created_at", { ascending: true })
      .range(from, to) as unknown as PromiseLike<{ data: PpRow[] | null; error: unknown }>,
  )
  const progress = await loadForRows(sb, rows.map(toRawPp), { logsSinceDays: READINESS_WINDOW_DAYS })
  return progress
    .filter((p) => p.current && (p.readiness.level === "ready" || (opts.includeAlmost && p.readiness.level === "almost")))
    .map((p) => ({
      patientId: p.patientId,
      patientProtocolId: p.patientProtocolId,
      protocolName: p.customName || p.protocolName,
      phaseName: p.current!.phase.name,
      phaseIndex: p.currentIndex,
      totalPhases: p.phases.length,
      isFinalPhase: p.readiness.isFinalPhase,
      level: p.readiness.level,
      label: p.readiness.label,
      day: p.current!.day,
      plannedDays: p.current!.plannedDays,
      adherence7: p.current!.adherence7,
      painAvg7: p.current!.pain7.avg,
    }))
}

// ─── Lekkie podsumowanie (do kart i list) ─────────────────────────────────────

export type ProtocolProgressSummary = {
  currentIndex: number
  totalPhases: number
  protocolWeek: number
  totalWeeks: number
  phaseDay: number | null
  phaseWeek: number | null
  phaseWeeks: number | null
  overdueDays: number
  phaseStartedAt: string | null
  adherence7: number | null
  painAvg7: number | null
  painMax7: number | null
  readinessLevel: ReadinessLevel
  readinessLabel: string
  isFinalPhase: boolean
  nextPhaseName: string | null
}

export function summarizeProgress(p: ProtocolProgress): ProtocolProgressSummary {
  return {
    currentIndex: p.currentIndex,
    totalPhases: p.phases.length,
    protocolWeek: p.protocolWeek,
    totalWeeks: p.totalWeeks,
    phaseDay: p.current?.day ?? null,
    phaseWeek: p.current?.week ?? null,
    phaseWeeks: p.current?.phase.durationWeeks ?? null,
    overdueDays: p.current?.overdueDays ?? 0,
    phaseStartedAt: p.current?.phase.actualStart ?? null,
    adherence7: p.current?.adherence7 ?? null,
    painAvg7: p.current?.pain7.avg ?? null,
    painMax7: p.current?.pain7.max ?? null,
    readinessLevel: p.readiness.level,
    readinessLabel: p.readiness.label,
    isFinalPhase: p.readiness.isFinalPhase,
    nextPhaseName: p.next?.name ?? null,
  }
}

// ─── Zadania na pulpicie „Dziś”: przejścia faz ───────────────────────────────

/** Ile dni bez ćwiczeń, żeby uznać protokół za porzucony (do zakończenia zbiorczego). */
export const STALE_PROTOCOL_DAYS = 30

export type PhaseTask = ReadyForNextPhaseSignal & {
  /** Powód na liście: czas fazy minął albo dane wskazują gotowość. */
  reason: "ready" | "time"
  nextPhaseName: string | null
  lastActivity: string | null
}

export type StaleProtocol = {
  patientId: string
  patientProtocolId: string
  protocolName: string
  phaseName: string | null
  lastActivity: string | null
}

/**
 * Lista „do kliknięcia” dla klinicysty: pacjenci, którym skończył się planowany czas fazy
 * (albo dane pokazują gotowość) i którzy ćwiczyli w ostatnich 30 dniach. Fazy nie przechodzą same —
 * klinicysta zatwierdza każde przejście. Protokoły bez ćwiczeń od 30 dni trafiają osobno (do zakończenia).
 */
export async function getPhaseTasks(practitionerId: string): Promise<{ due: PhaseTask[]; stale: StaleProtocol[] }> {
  const sb = createServiceClient()
  const rows = await fetchAllPages<PpRow>((from, to) =>
    sb.from("patient_protocols")
      .select(PP_SELECT)
      .eq("practitioner_id", practitionerId)
      .eq("status", "active")
      .order("created_at", { ascending: true })
      .range(from, to) as unknown as PromiseLike<{ data: PpRow[] | null; error: unknown }>,
  )
  const progress = await loadForRows(sb, rows.map(toRawPp), { logsSinceDays: READINESS_WINDOW_DAYS })

  // Ostatnia aktywność pacjenta (dowolny program) w oknie 30 dni.
  const patientIds = [...new Set(progress.map((p) => p.patientId))]
  const since = new Date(Date.now() - STALE_PROTOCOL_DAYS * 86400000).toISOString().slice(0, 19)
  const last = new Map<string, string>()
  for (const ids of chunk(patientIds, 100)) {
    const logs = await fetchAllPages<{ patient_id: string; logged_at: string }>((from, to) =>
      sb.from("patient_exercise_logs").select("patient_id, logged_at").in("patient_id", ids).gte("logged_at", since)
        .range(from, to) as unknown as PromiseLike<{ data: { patient_id: string; logged_at: string }[] | null; error: unknown }>,
    )
    for (const l of logs) if (!last.has(l.patient_id) || last.get(l.patient_id)! < l.logged_at) last.set(l.patient_id, l.logged_at)
  }

  const due: PhaseTask[] = []
  const stale: StaleProtocol[] = []
  for (const p of progress) {
    const lastActivity = last.get(p.patientId) ?? null
    const name = p.customName || p.protocolName
    if (!lastActivity) {
      stale.push({ patientId: p.patientId, patientProtocolId: p.patientProtocolId, protocolName: name, phaseName: p.current?.phase.name ?? null, lastActivity })
      continue
    }
    if (!p.current) continue
    const isReady = p.readiness.level === "ready"
    const timeUp = p.current.day >= p.current.plannedDays
    if (!isReady && !timeUp) continue
    due.push({
      patientId: p.patientId,
      patientProtocolId: p.patientProtocolId,
      protocolName: name,
      phaseName: p.current.phase.name,
      phaseIndex: p.currentIndex,
      totalPhases: p.phases.length,
      isFinalPhase: p.readiness.isFinalPhase,
      level: p.readiness.level,
      label: p.readiness.label,
      day: p.current.day,
      plannedDays: p.current.plannedDays,
      adherence7: p.current.adherence7,
      painAvg7: p.current.pain7.avg,
      reason: isReady ? "ready" : "time",
      nextPhaseName: p.phases[p.currentIndex + 1]?.name ?? null,
      lastActivity,
    })
  }
  due.sort((a, b) => (a.reason === b.reason ? b.day - b.plannedDays - (a.day - a.plannedDays) : a.reason === "ready" ? -1 : 1))
  return { due, stale }
}
