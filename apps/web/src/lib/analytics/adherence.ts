/**
 * Współpraca z programem (adherencja) — czyste obliczenia, bez dostępu do bazy.
 *
 * Wejście: programy pacjenta (z ćwiczeniami) i jego logi wykonanych ćwiczeń.
 * Wyjście: raport dla klinicysty — plan vs wykonanie per dzień / tydzień / program / ćwiczenie,
 * seria dni, ostatnia aktywność, sesje, trend.
 *
 * ZAŁOŻENIA (świadome uproszczenia — model danych nie ma pola częstotliwości):
 *
 * 1. Plan: każde ćwiczenie programu jest zaplanowane RAZ DZIENNIE, każdego dnia
 *    od `start_date` do `end_date` włącznie (lub do dziś, jeśli program trwa / nie ma końca).
 *    Program wstrzymany (`paused`) nie ma planu od dnia `pausedSince` (jeśli znany).
 *    Program `completed` ma plan tylko do `end_date` (ustawiane przy zakończeniu).
 * 2. Dni liczymy w strefie Europe/Warsaw. `start_date`/`end_date` w bazie to daty
 *    kalendarzowe (północ), `logged_at` to znacznik czasu UTC bez strefy.
 * 3. Wykonanie: para (ćwiczenie, dzień) liczy się raz. Kilka logów tego samego ćwiczenia
 *    w jednym dniu nie podbija wyniku ponad 100%. Gdy ćwiczenie ma zadane serie, a pacjent
 *    zrobił ich mniej, zalicza się proporcjonalnie (np. 2 z 3 serii = 0,67).
 * 4. Dzisiejszy dzień jeszcze trwa: wchodzi do mianownika tylko wtedy, gdy pacjent już
 *    coś dziś zrobił w danym programie. Inaczej poranny podgląd zaniżałby wynik.
 * 5. Logi spoza okna planu (np. pacjent ćwiczy dalej po `end_date`, a program nie jest
 *    zakończony — aplikacja pacjenta nie ukrywa programów po terminie) liczą się jako
 *    aktywność (kalendarz, seria, ostatnia aktywność, sesje), ale nie do % planu.
 *    Raportujemy je osobno jako „poza planem”.
 * 6. Sesja = ciąg logów z przerwami nie dłuższymi niż `sessionGapMinutes` (domyślnie 90 min),
 *    niezależnie od programu. Dzień sesji = dzień pierwszego logu.
 * 7. Seria (streak) = kolejne dni z jakąkolwiek aktywnością, kończące się dziś albo wczoraj
 *    (jeśli dziś jeszcze nic nie było, seria z wczoraj nadal trwa).
 * 8. Tygodnie od poniedziałku (ISO). „Ten tydzień” = od poniedziałku do dziś.
 * 9. Trend = różnica % adherencji ten tydzień vs poprzedni (w punktach procentowych);
 *    zmiana < 5 pp to „bez zmian”.
 */

import { engagementDays, patientEngagement, type EngagementLog, type EngagementProgram } from "./engagement"

export const ADHERENCE_TZ = "Europe/Warsaw"
export const DEFAULT_SESSION_GAP_MINUTES = 90
export const TREND_FLAT_THRESHOLD_PTS = 5

/** Data kalendarzowa `YYYY-MM-DD` (w strefie Europe/Warsaw). */
export type DayKey = string

export type ProgramStatus = "active" | "completed" | "paused"

export interface AdherenceItemInput {
  id: string
  exerciseId: string | null
  name: string
  sets: number | null
  reps: number | null
  durationSeconds: number | null
}

export interface AdherenceProgramInput {
  id: string
  name: string
  status: ProgramStatus | string
  /** Data startu (`YYYY-MM-DD` lub ISO — liczy się część datowa). */
  startDate: string
  /** Data końca włącznie (`YYYY-MM-DD` lub ISO) albo null = bezterminowo. */
  endDate: string | null
  /** Dla `paused`: od kiedy wstrzymany (jeśli wiadomo). */
  pausedSince?: string | null
  /** Ile dni w tygodniu pacjent ma ćwiczyć (1–7); null/brak = codziennie. */
  sessionsPerWeek?: number | null
  /** Dla `completed`: kiedy zamknięto (updated_at). Program zamknięty przy zmianie fazy
   * ma często end_date w przyszłości — bez tego wisiałby w planie obok nowej fazy. */
  closedAt?: string | null
  items: AdherenceItemInput[]
}

/**
 * Udział dnia w planie: przy 3× w tygodniu każdy dzień „waży” 3/7 dnia ćwiczeń.
 * Okno tygodniowe ma więc w planie dokładnie 3 dni; wykonanie liczymy względem tego (max 100%).
 */
function dayShare(p: AdherenceProgramInput): number {
  const f = p.sessionsPerWeek
  return f && f >= 1 && f <= 7 ? f / 7 : 1
}

export interface AdherenceLogInput {
  programId: string
  programItemId: string | null
  /** Znacznik czasu UTC (z „Z” albo bez strefy — wtedy traktowany jako UTC). */
  loggedAt: string
  completedSets: number | null
  painAfter: number | null
}

export interface AdherenceOptions {
  /** „Teraz” — domyślnie `new Date()`. Wstrzykiwalne dla testów i SSR. */
  now?: Date
  /** Ile tygodni pokazuje kalendarz aktywności (domyślnie 12). */
  heatmapWeeks?: number
  /** Ile tygodni pokazuje wykres tygodniowy (domyślnie 12). */
  weeklyWeeks?: number
  sessionGapMinutes?: number
}

export interface RateWindow {
  from: DayKey
  to: DayKey
  /** Zaplanowane jednostki (ćwiczenie × dzień) w dniach ocenianych. */
  planned: number
  /** Wykonane jednostki (z częściowym zaliczeniem serii). */
  done: number
  /** 0–100 albo null, gdy w oknie nic nie było zaplanowane. */
  pct: number | null
}

export interface PeriodActivity extends RateWindow {
  sessions: number
  activeDays: number
  logs: number
}

export interface DayCell {
  date: DayKey
  /** Zaplanowane ćwiczenia tego dnia (0 = brak planu). */
  planned: number
  done: number
  /** % planu tego dnia; null gdy brak planu albo dzień nieoceniany (przyszłość / dziś bez aktywności). */
  pct: number | null
  /** Liczba logów (w tym poza planem). */
  logs: number
  /** Logi spoza okna planu. */
  offPlanLogs: number
  isToday: boolean
  isFuture: boolean
}

export interface WeekStat extends PeriodActivity {
  weekStart: DayKey
  weekEnd: DayKey
  /** Tydzień jeszcze trwa. */
  isCurrent: boolean
}

export type ExerciseFlag = "never" | "low" | "pain" | "dropped"

export interface ExerciseStat {
  itemId: string
  programId: string
  programName: string
  /** Stan programu, z którego pochodzi ćwiczenie (trwające idą na górę listy). */
  programPhase: ProgramPhase
  programStartDate: DayKey
  exerciseId: string | null
  name: string
  prescription: string | null
  plannedDays: number
  doneDays: number
  /** % zaliczenia w całym oknie planu (null = jeszcze nic nie zaplanowane). */
  pct: number | null
  /** % zaliczenia w ostatnich 14 dniach (null = brak planu w tym oknie). */
  pct14: number | null
  logs: number
  avgPainAfter: number | null
  painReports: number
  lastDoneAt: string | null
  flags: ExerciseFlag[]
}

export type ProgramPhase = "upcoming" | "running" | "ended"

export interface ProgramStat {
  id: string
  name: string
  status: string
  phase: ProgramPhase
  startDate: DayKey
  endDate: DayKey | null
  itemCount: number
  /** Dni planu, które już minęły (ocenione). */
  daysElapsed: number
  /** Łączna liczba dni planu (null = bezterminowo). */
  daysTotal: number | null
  planned: number
  done: number
  pct: number | null
  pct7: number | null
  logs: number
  offPlanLogs: number
  lastActivityAt: string | null
}

export interface AdherenceReport {
  today: DayKey
  /** Czy w ogóle jest coś zaplanowanego do dziś (w zakresie programów). */
  hasPlan: boolean
  hasActivity: boolean
  overall: RateWindow
  last7: RateWindow
  last30: RateWindow
  thisWeek: PeriodActivity
  lastWeek: PeriodActivity
  trend: { deltaPts: number | null; direction: "up" | "down" | "flat" | null }
  lastActivityAt: string | null
  lastActivityDay: DayKey | null
  /** Dni od ostatniej aktywności (0 = dziś). null = nigdy. */
  daysInactive: number | null
  currentStreak: number
  longestStreak: number
  totalLogs: number
  offPlanLogs: number
  totalSessions: number
  avgPainAfter: number | null
  heatmap: DayCell[]
  weeks: WeekStat[]
  exercises: ExerciseStat[]
  programs: ProgramStat[]
}

// ─── Daty ────────────────────────────────────────────────────────────────────

const dayFmt = new Intl.DateTimeFormat("en-CA", {
  timeZone: ADHERENCE_TZ,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
})

/** Parsuje znacznik czasu z bazy; brak strefy = UTC. */
export function parseUtc(ts: string): Date {
  const hasZone = /([zZ]|[+-]\d{2}:?\d{2})$/.test(ts)
  return new Date(hasZone ? ts : `${ts.replace(" ", "T")}Z`)
}

/** Dzień kalendarzowy (Europe/Warsaw) dla chwili w czasie. */
export function toDayKey(d: Date): DayKey {
  return dayFmt.format(d)
}

/** Data kalendarzowa z pola date/timestamp (bez przeliczania stref). */
export function calendarDay(value: string): DayKey {
  return value.slice(0, 10)
}

function dayToUtc(day: DayKey): number {
  const [y, m, d] = day.split("-").map(Number)
  return Date.UTC(y, m - 1, d)
}

export function addDays(day: DayKey, n: number): DayKey {
  return new Date(dayToUtc(day) + n * 86_400_000).toISOString().slice(0, 10)
}

export function diffDays(a: DayKey, b: DayKey): number {
  return Math.round((dayToUtc(a) - dayToUtc(b)) / 86_400_000)
}

/** Poniedziałek tygodnia, w którym leży dzień. */
export function weekStart(day: DayKey): DayKey {
  const dow = new Date(dayToUtc(day)).getUTCDay() // 0 = niedziela
  return addDays(day, -((dow + 6) % 7))
}

function minDay(a: DayKey, b: DayKey): DayKey {
  return a < b ? a : b
}

function pct(done: number, planned: number): number | null {
  if (planned <= 0) return null
  return Math.round(Math.min(1, done / planned) * 100)
}

function round1(n: number): number {
  return Math.round(n * 10) / 10
}

export function formatPrescription(i: Pick<AdherenceItemInput, "sets" | "reps" | "durationSeconds">): string | null {
  const parts: string[] = []
  if (i.sets) parts.push(`${i.sets} ×`)
  if (i.reps) parts.push(`${i.reps}`)
  else if (i.durationSeconds) parts.push(i.durationSeconds >= 60 && i.durationSeconds % 60 === 0 ? `${i.durationSeconds / 60} min` : `${i.durationSeconds} s`)
  if (!parts.length) return null
  if (parts.length === 1 && i.sets) return `${i.sets} serie`
  return parts.join(" ")
}

// ─── Okno planu ──────────────────────────────────────────────────────────────

interface PlanWindow {
  start: DayKey
  /** Ostatni dzień planu, który mógł już nastąpić (≤ dziś). null = plan jeszcze się nie zaczął. */
  endToDate: DayKey | null
  /** Ostatni dzień planu w ogóle (null = bezterminowo). */
  endPlanned: DayKey | null
}

export function planWindow(p: AdherenceProgramInput, today: DayKey): PlanWindow {
  const start = calendarDay(p.startDate)
  let endPlanned = p.endDate ? calendarDay(p.endDate) : null
  if (p.status === "completed" && p.closedAt) {
    const closed = toDayKey(parseUtc(p.closedAt))
    endPlanned = endPlanned ? minDay(endPlanned, closed) : closed
  }
  if (p.status === "paused" && p.pausedSince) {
    const pauseEnd = addDays(calendarDay(p.pausedSince), -1)
    endPlanned = endPlanned ? minDay(endPlanned, pauseEnd) : pauseEnd
  }
  const cap = endPlanned ? minDay(endPlanned, today) : today
  return { start, endToDate: cap >= start ? cap : null, endPlanned }
}

const PHASE_ORDER: Record<ProgramPhase, number> = { running: 0, upcoming: 1, ended: 2 }

function programPhase(w: PlanWindow, today: DayKey): ProgramPhase {
  if (w.start > today) return "upcoming"
  if (w.endPlanned && w.endPlanned < today) return "ended"
  return "running"
}

// ─── Obliczenia ──────────────────────────────────────────────────────────────

interface ParsedLog {
  programId: string
  itemId: string | null
  at: Date
  iso: string
  day: DayKey
  credit: number
  painAfter: number | null
  inPlan: boolean
}

/** Komórka (program, dzień) planu. */
interface PlanCell {
  planned: number
  done: number
  evaluated: boolean
}

/**
 * Główna funkcja: raport adherencji dla zestawu programów (wszystkich albo jednego).
 * Logi programów spoza zestawu są ignorowane.
 */
export function computeAdherence(
  programs: AdherenceProgramInput[],
  logs: AdherenceLogInput[],
  options: AdherenceOptions = {}
): AdherenceReport {
  const now = options.now ?? new Date()
  const today = toDayKey(now)
  const heatmapWeeks = options.heatmapWeeks ?? 12
  const weeklyWeeks = options.weeklyWeeks ?? 12
  const gapMs = (options.sessionGapMinutes ?? DEFAULT_SESSION_GAP_MINUTES) * 60_000

  const programById = new Map(programs.map((p) => [p.id, p]))
  const windows = new Map(programs.map((p) => [p.id, planWindow(p, today)]))
  const itemById = new Map<string, { item: AdherenceItemInput; programId: string }>()
  for (const p of programs) for (const it of p.items) itemById.set(it.id, { item: it, programId: p.id })

  // 1) Logi → dzień, zaliczenie, w planie / poza planem
  const parsed: ParsedLog[] = []
  for (const l of logs) {
    if (!programById.has(l.programId)) continue
    const at = parseUtc(l.loggedAt)
    if (isNaN(at.getTime())) continue
    const day = toDayKey(at)
    const w = windows.get(l.programId)!
    const inPlan = w.endToDate !== null && day >= w.start && day <= w.endToDate
    const item = l.programItemId ? itemById.get(l.programItemId)?.item : undefined
    let credit = 1
    if (item?.sets && item.sets > 0 && l.completedSets !== null && l.completedSets !== undefined) {
      credit = Math.max(0, Math.min(1, l.completedSets / item.sets))
    }
    parsed.push({
      programId: l.programId,
      itemId: l.programItemId,
      at,
      iso: at.toISOString(),
      day,
      credit,
      painAfter: l.painAfter,
      inPlan,
    })
  }
  parsed.sort((a, b) => a.at.getTime() - b.at.getTime())

  // 2) Najlepsze zaliczenie per (ćwiczenie, dzień) — duplikaty nie podbijają wyniku
  const creditByItemDay = new Map<string, number>() // `${itemId}|${day}`
  const programActiveDays = new Map<string, Set<DayKey>>()
  for (const l of parsed) {
    let s = programActiveDays.get(l.programId)
    if (!s) programActiveDays.set(l.programId, (s = new Set()))
    s.add(l.day)
    if (!l.inPlan || !l.itemId || !itemById.has(l.itemId)) continue
    const k = `${l.itemId}|${l.day}`
    creditByItemDay.set(k, Math.max(creditByItemDay.get(k) ?? 0, l.credit))
  }

  // 3) Komórki planu (program × dzień)
  const cells = new Map<string, Map<DayKey, PlanCell>>()
  for (const p of programs) {
    const w = windows.get(p.id)!
    const m = new Map<DayKey, PlanCell>()
    cells.set(p.id, m)
    if (!w.endToDate || p.items.length === 0) continue
    const active = programActiveDays.get(p.id)
    for (let d = w.start; d <= w.endToDate; d = addDays(d, 1)) {
      let done = 0
      for (const it of p.items) done += creditByItemDay.get(`${it.id}|${d}`) ?? 0
      const evaluated = d < today || (d === today && !!active?.has(d))
      m.set(d, { planned: p.items.length * dayShare(p), done, evaluated })
    }
  }

  // Wynik PACJENTA (wszystkie programy razem) — dni treningowe, patrz engagement.ts.
  const engPrograms: EngagementProgram[] = programs.map((p) => {
    const w = windows.get(p.id)!
    return { id: p.id, startDay: w.start, endDay: w.endPlanned, itemCount: p.items.length, itemIds: p.items.map((i) => i.id), sessionsPerWeek: p.sessionsPerWeek ?? null }
  })
  const engLogs: EngagementLog[] = parsed.map((l) => ({ programId: l.programId, itemId: l.itemId, day: l.day, credit: l.credit }))
  const engDayPct = new Map<DayKey, number | null>()
  for (const d of engagementDays(engPrograms, engLogs, addDays(today, -7 * Math.max(heatmapWeeks, weeklyWeeks) - 7), today, today)) {
    engDayPct.set(d.day, d.evaluated && d.share > 0 ? Math.round(d.credit * 100) : null)
  }

  const rate = (from: DayKey, to: DayKey, programIds?: string[]): RateWindow => {
    if (!programIds) {
      const e = patientEngagement(engPrograms, engLogs, from, to, today)
      return { from, to, planned: e.planned, done: e.done, pct: e.pct }
    }
    let planned = 0
    let done = 0
    for (const id of programIds ?? programs.map((p) => p.id)) {
      for (const [d, c] of cells.get(id) ?? []) {
        if (d < from || d > to || !c.evaluated) continue
        planned += c.planned
        done += c.done
      }
    }
    return { from, to, planned, done: round1(done), pct: pct(done, planned) }
  }

  // 4) Sesje
  const sessionDays: DayKey[] = []
  let lastAt = -Infinity
  for (const l of parsed) {
    const t = l.at.getTime()
    if (t - lastAt > gapMs) sessionDays.push(l.day)
    lastAt = t
  }

  // 5) Aktywność dzienna
  const logsByDay = new Map<DayKey, number>()
  const offByDay = new Map<DayKey, number>()
  for (const l of parsed) {
    logsByDay.set(l.day, (logsByDay.get(l.day) ?? 0) + 1)
    if (!l.inPlan) offByDay.set(l.day, (offByDay.get(l.day) ?? 0) + 1)
  }
  const activeDays = [...logsByDay.keys()].sort()

  const activity = (from: DayKey, to: DayKey) => {
    let logsN = 0
    let days = 0
    for (const [d, n] of logsByDay) if (d >= from && d <= to) { logsN += n; days++ }
    const sessions = sessionDays.filter((d) => d >= from && d <= to).length
    return { logs: logsN, activeDays: days, sessions }
  }

  // 6) Seria
  const activeSet = new Set(activeDays)
  let currentStreak = 0
  {
    let d = activeSet.has(today) ? today : addDays(today, -1)
    while (activeSet.has(d)) { currentStreak++; d = addDays(d, -1) }
  }
  let longestStreak = 0
  {
    let run = 0
    let prev: DayKey | null = null
    for (const d of activeDays) {
      run = prev && diffDays(d, prev) === 1 ? run + 1 : 1
      longestStreak = Math.max(longestStreak, run)
      prev = d
    }
  }

  const last = parsed.at(-1) ?? null
  const lastActivityDay = last?.day ?? null

  // 7) Okna
  const thisWeekStart = weekStart(today)
  const lastWeekStart = addDays(thisWeekStart, -7)
  const thisWeek: PeriodActivity = { ...rate(thisWeekStart, today), ...activity(thisWeekStart, today) }
  const lastWeekEnd = addDays(thisWeekStart, -1)
  const lastWeek: PeriodActivity = { ...rate(lastWeekStart, lastWeekEnd), ...activity(lastWeekStart, lastWeekEnd) }
  let deltaPts: number | null = null
  let direction: AdherenceReport["trend"]["direction"] = null
  if (thisWeek.pct !== null && lastWeek.pct !== null) {
    deltaPts = thisWeek.pct - lastWeek.pct
    direction = Math.abs(deltaPts) < TREND_FLAT_THRESHOLD_PTS ? "flat" : deltaPts > 0 ? "up" : "down"
  }

  const earliestStart = programs.reduce<DayKey | null>((acc, p) => {
    const s = windows.get(p.id)!.start
    return acc === null || s < acc ? s : acc
  }, null)
  const overall = rate(earliestStart ?? today, today)

  // 8) Kalendarz
  const heatStart = addDays(thisWeekStart, -7 * (heatmapWeeks - 1))
  const heatmap: DayCell[] = []
  for (let i = 0; i < heatmapWeeks * 7; i++) {
    const d = addDays(heatStart, i)
    let planned = 0
    let done = 0
    // % liczymy tylko z programów ocenianych tego dnia (dziś: tylko te już ruszone)
    let evPlanned = 0
    let evDone = 0
    for (const p of programs) {
      const c = cells.get(p.id)?.get(d)
      if (!c) continue
      planned += c.planned
      done += c.done
      if (c.evaluated) { evPlanned += c.planned; evDone += c.done }
    }
    heatmap.push({
      date: d,
      planned,
      done: round1(done),
      pct: engDayPct.has(d) ? (engDayPct.get(d) ?? null) : pct(evDone, evPlanned),
      logs: logsByDay.get(d) ?? 0,
      offPlanLogs: offByDay.get(d) ?? 0,
      isToday: d === today,
      isFuture: d > today,
    })
  }

  // 9) Tygodnie
  const weeks: WeekStat[] = []
  for (let i = weeklyWeeks - 1; i >= 0; i--) {
    const ws = addDays(thisWeekStart, -7 * i)
    const we = addDays(ws, 6)
    const to = minDay(we, today)
    weeks.push({ ...rate(ws, to), ...activity(ws, to), weekStart: ws, weekEnd: we, isCurrent: i === 0 })
  }

  // 10) Ćwiczenia
  const from14 = addDays(today, -13)
  const logsByItem = new Map<string, ParsedLog[]>()
  for (const l of parsed) {
    if (!l.itemId) continue
    const arr = logsByItem.get(l.itemId)
    if (arr) arr.push(l)
    else logsByItem.set(l.itemId, [l])
  }
  const exercises: ExerciseStat[] = []
  for (const p of programs) {
    const pc = cells.get(p.id)!
    const share = dayShare(p)
    for (const it of p.items) {
      let plannedDays = 0
      let doneDays = 0
      let planned14 = 0
      let done14 = 0
      let days14 = 0
      for (const [d, c] of pc) {
        if (!c.evaluated) continue
        const cr = creditByItemDay.get(`${it.id}|${d}`) ?? 0
        plannedDays += share
        doneDays += cr
        if (d >= from14) { planned14 += share; done14 += cr; days14++ }
      }
      plannedDays = round1(plannedDays)
      const itLogs = logsByItem.get(it.id) ?? []
      const pains = itLogs.filter((l) => l.painAfter !== null).map((l) => l.painAfter as number)
      const avgPain = pains.length ? round1(pains.reduce((s, x) => s + x, 0) / pains.length) : null
      const itemPct = pct(doneDays, plannedDays)
      const itemPct14 = pct(done14, planned14)
      const flags: ExerciseFlag[] = []
      if (plannedDays > 0 && itLogs.length === 0) flags.push("never")
      else if (itemPct !== null && itemPct < 50) flags.push("low")
      if (itemPct !== null && itemPct >= 50 && itemPct14 !== null && days14 >= 7 && itemPct - itemPct14 >= 25) flags.push("dropped")
      if (avgPain !== null && avgPain >= 5) flags.push("pain")
      exercises.push({
        itemId: it.id,
        programId: p.id,
        programName: p.name,
        programPhase: programPhase(windows.get(p.id)!, today),
        programStartDate: windows.get(p.id)!.start,
        exerciseId: it.exerciseId,
        name: it.name,
        prescription: formatPrescription(it),
        plannedDays,
        doneDays: round1(doneDays),
        pct: itemPct,
        pct14: itemPct14,
        logs: itLogs.length,
        avgPainAfter: avgPain,
        painReports: pains.length,
        lastDoneAt: itLogs.at(-1)?.iso ?? null,
        flags,
      })
    }
  }
  exercises.sort(compareExercises)

  // 11) Programy
  const programStats: ProgramStat[] = programs.map((p) => {
    const w = windows.get(p.id)!
    const r = rate(w.start, today, [p.id])
    const r7 = rate(addDays(today, -6), today, [p.id])
    const pl = parsed.filter((l) => l.programId === p.id)
    const evaluatedDays = [...(cells.get(p.id)?.values() ?? [])].filter((c) => c.evaluated).length
    const phase = programPhase(w, today)
    return {
      id: p.id,
      name: p.name,
      status: p.status,
      phase,
      startDate: w.start,
      endDate: w.endPlanned,
      itemCount: p.items.length,
      daysElapsed: evaluatedDays,
      daysTotal: w.endPlanned ? diffDays(w.endPlanned, w.start) + 1 : null,
      planned: r.planned,
      done: r.done,
      pct: r.pct,
      pct7: r7.pct,
      logs: pl.length,
      offPlanLogs: pl.filter((l) => !l.inPlan).length,
      lastActivityAt: pl.at(-1)?.iso ?? null,
    }
  })
  programStats.sort((a, b) => PHASE_ORDER[a.phase] - PHASE_ORDER[b.phase] || b.startDate.localeCompare(a.startDate))

  const allPains = parsed.filter((l) => l.painAfter !== null).map((l) => l.painAfter as number)

  return {
    today,
    hasPlan: overall.planned > 0,
    hasActivity: parsed.length > 0,
    overall,
    last7: rate(addDays(today, -6), today),
    last30: rate(addDays(today, -29), today),
    thisWeek,
    lastWeek,
    trend: { deltaPts, direction },
    lastActivityAt: last?.iso ?? null,
    lastActivityDay,
    daysInactive: lastActivityDay ? diffDays(today, lastActivityDay) : null,
    currentStreak,
    longestStreak,
    totalLogs: parsed.length,
    offPlanLogs: parsed.filter((l) => !l.inPlan).length,
    totalSessions: sessionDays.length,
    avgPainAfter: allPains.length ? round1(allPains.reduce((s, x) => s + x, 0) / allPains.length) : null,
    heatmap,
    weeks,
    exercises,
    programs: programStats,
  }
}

/**
 * Kolejność „problemy na górze”: najpierw ćwiczenia z trwających programów, w nich te
 * z planem i najniższym % wykonania,
 * przy remisie — wyższy średni ból; na końcu ćwiczenia bez planu (np. program jeszcze nie ruszył).
 */
export function compareExercises(a: ExerciseStat, b: ExerciseStat): number {
  if (a.programPhase !== b.programPhase) return PHASE_ORDER[a.programPhase] - PHASE_ORDER[b.programPhase]
  // Wśród zakończonych — najpierw najnowszy program (stare fazy nie zasłaniają bieżących problemów)
  if (a.programPhase === "ended" && a.programStartDate !== b.programStartDate) {
    return b.programStartDate.localeCompare(a.programStartDate)
  }
  if (a.pct === null && b.pct !== null) return 1
  if (b.pct === null && a.pct !== null) return -1
  if (a.pct !== null && b.pct !== null && a.pct !== b.pct) return a.pct - b.pct
  const pa = a.avgPainAfter ?? -1
  const pb = b.avgPainAfter ?? -1
  if (pa !== pb) return pb - pa
  return a.name.localeCompare(b.name, "pl")
}

export interface PatientAdherence {
  /** Wszystkie programy razem. */
  all: AdherenceReport
  /** Raport per program (klucz = id programu). */
  byProgram: Record<string, AdherenceReport>
}

/** Raport zbiorczy + per program (do przełącznika programów w UI). */
export function computePatientAdherence(
  programs: AdherenceProgramInput[],
  logs: AdherenceLogInput[],
  options: AdherenceOptions = {}
): PatientAdherence {
  const now = options.now ?? new Date()
  const opts = { ...options, now }
  const byProgram: Record<string, AdherenceReport> = {}
  for (const p of programs) {
    byProgram[p.id] = computeAdherence([p], logs.filter((l) => l.programId === p.id), opts)
  }
  return { all: computeAdherence(programs, logs, opts), byProgram }
}

/** Kolor/poziom dla % (spójny w całym module). */
export function adherenceLevel(p: number | null): "none" | "good" | "fair" | "poor" {
  if (p === null) return "none"
  if (p >= 70) return "good"
  if (p >= 40) return "fair"
  return "poor"
}
