/**
 * Postęp pacjenta na ekranie startowym portalu (/p/[kod]).
 *
 * Wszystkie funkcje są czyste: dostają już pobrane wiersze i „dzisiejszy dzień"
 * jako argument, więc liczą to samo na serwerze, w testach i w przeglądarce.
 *
 * Dni są kluczami "YYYY-MM-DD" w strefie czasowej pacjenta (Europe/Warsaw).
 * `patient_exercise_logs.logged_at` to `timestamp` bez strefy zapisywany
 * przez Postgresa w UTC — bez przeliczenia sesja o 23:30 w Polsce wpadłaby
 * w kalendarzu w następny dzień i psuła passę.
 */

export const PATIENT_TIME_ZONE = "Europe/Warsaw"

/** Dzień kalendarzowy, np. "2026-12-19". */
export type DayKey = string

/** Jeden wpis z `patient_exercise_logs` — tylko pola potrzebne do statystyk. */
export type ProgressLog = {
  programId: string
  programItemId: string | null
  /** VAS 0–10 po sesji; zapisywany zwykle tylko przy ostatnim ćwiczeniu sesji. */
  painAfter: number | null
  /** Surowa wartość z bazy (UTC, często bez sufiksu strefy). */
  loggedAt: string
}

/** Program pacjenta, z którego wynika plan na dany dzień. */
export type PlannedProgram = {
  id: string
  status: string
  startDate: string | null
  endDate: string | null
  itemIds: string[]
  /** Ile dni w tygodniu (1–7) zlecił fizjoterapeuta; null = codziennie. */
  sessionsPerWeek?: number | null
}

// ─── Daty ────────────────────────────────────────────────────────────────────

const dayFormatterCache = new Map<string, Intl.DateTimeFormat>()

function dayFormatter(timeZone: string) {
  let f = dayFormatterCache.get(timeZone)
  if (!f) {
    // en-CA formatuje jako YYYY-MM-DD
    f = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" })
    dayFormatterCache.set(timeZone, f)
  }
  return f
}

/**
 * Parsuje znacznik czasu z bazy. Wartość bez strefy (`timestamp` w Postgresie)
 * traktujemy jako UTC — tak zapisuje ją `defaultNow()` na serwerze Supabase.
 */
export function parseDbTimestamp(value: string): Date {
  const hasZone = /([zZ]|[+-]\d{2}(:?\d{2})?)$/.test(value)
  return new Date(hasZone ? value : `${value.replace(" ", "T")}Z`)
}

/** Dzień kalendarzowy danej chwili w strefie pacjenta. */
export function toDayKey(date: Date, timeZone = PATIENT_TIME_ZONE): DayKey {
  return dayFormatter(timeZone).format(date)
}

/** Dzień kalendarzowy wartości z bazy; daty bez godziny ("2026-12-13") zostają bez zmian. */
export function dbValueToDayKey(value: string, timeZone = PATIENT_TIME_ZONE): DayKey {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value
  // start_date/end_date programu to północ bez strefy — to dzień, nie chwila
  if (/^\d{4}-\d{2}-\d{2}[T ]00:00:00(\.0+)?$/.test(value)) return value.slice(0, 10)
  return toDayKey(parseDbTimestamp(value), timeZone)
}

function keyToUtcDate(day: DayKey): Date {
  return new Date(`${day}T00:00:00Z`)
}

/** Przesuwa dzień o `n` dni (n może być ujemne). */
export function addDays(day: DayKey, n: number): DayKey {
  const d = keyToUtcDate(day)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}

/** 0 = poniedziałek … 6 = niedziela (polski kalendarz). */
export function weekdayMondayFirst(day: DayKey): number {
  return (keyToUtcDate(day).getUTCDay() + 6) % 7
}

/** Poniedziałek tygodnia, w którym leży `day`. */
export function startOfWeek(day: DayKey): DayKey {
  return addDays(day, -weekdayMondayFirst(day))
}

/** Liczba dni od `from` do `to` (to − from). */
export function daysBetween(from: DayKey, to: DayKey): number {
  return Math.round((keyToUtcDate(to).getTime() - keyToUtcDate(from).getTime()) / 86_400_000)
}

// ─── Aktywność i passa ───────────────────────────────────────────────────────

/** Dni, w których pacjent zapisał choć jedno ćwiczenie. */
export function activeDaySet(logs: ProgressLog[], timeZone = PATIENT_TIME_ZONE): Set<DayKey> {
  const out = new Set<DayKey>()
  for (const l of logs) out.add(toDayKey(parseDbTimestamp(l.loggedAt), timeZone))
  return out
}

export type Streak = {
  /** Kolejne dni z ćwiczeniem, kończące się dziś lub wczoraj. */
  current: number
  /** Najdłuższa seria w dostępnym oknie danych. */
  best: number
  /** Czy dziś już coś zrobiono (jeśli nie, passa „czeka" do północy). */
  activeToday: boolean
}

/**
 * Passa = liczba kolejnych dni z co najmniej jednym zapisanym ćwiczeniem.
 * Dzień bez ćwiczeń przerywa ją dopiero, gdy się skończy: jeśli dziś jeszcze
 * nic nie zrobiono, liczymy od wczoraj, żeby rano nie pokazywać zera.
 */
export function computeStreak(activeDays: Set<DayKey>, today: DayKey): Streak {
  const activeToday = activeDays.has(today)
  let current = 0
  let cursor = activeToday ? today : addDays(today, -1)
  while (activeDays.has(cursor)) {
    current++
    cursor = addDays(cursor, -1)
  }

  let best = 0
  const sorted = [...activeDays].sort()
  let run = 0
  let prev: DayKey | null = null
  for (const day of sorted) {
    run = prev !== null && daysBetween(prev, day) === 1 ? run + 1 : 1
    best = Math.max(best, run)
    prev = day
  }

  return { current, best: Math.max(best, current), activeToday }
}

// ─── Plan i wykonanie ────────────────────────────────────────────────────────

/**
 * ZAŁOŻENIE „zaplanowanego" ćwiczenia: schemat nie ma częstotliwości (np. 3×
 * w tygodniu), a programy domowe w gabinecie są zlecane codziennie. Dlatego
 * każde ćwiczenie aktywnego programu jest zaplanowane raz na każdy dzień
 * między `start_date` a `end_date` (włącznie). Programy zakończone/wstrzymane
 * nie wchodzą do planu — nie znamy dnia, w którym je zamknięto.
 */
export function isProgramPlannedOn(program: PlannedProgram, day: DayKey): boolean {
  if (program.status !== "active") return false
  if (program.startDate && day < dbValueToDayKey(program.startDate)) return false
  if (program.endDate && day > dbValueToDayKey(program.endDate)) return false
  return true
}

export type DayPlan = {
  day: DayKey
  planned: number
  /** Różne zaplanowane ćwiczenia zapisane tego dnia (powtórka tego samego liczy się raz). */
  done: number
  /** Czy był jakikolwiek wpis (także z programu spoza planu). */
  active: boolean
}

/** Grupuje wpisy po dniu → zbiór id pozycji programu. */
function itemsDoneByDay(logs: ProgressLog[], timeZone: string): Map<DayKey, Set<string>> {
  const out = new Map<DayKey, Set<string>>()
  for (const l of logs) {
    if (!l.programItemId) continue
    const day = toDayKey(parseDbTimestamp(l.loggedAt), timeZone)
    let set = out.get(day)
    if (!set) out.set(day, (set = new Set()))
    set.add(l.programItemId)
  }
  return out
}

/** Plan i wykonanie dla kolejnych dni `days`. */
export function dayPlans(
  programs: PlannedProgram[],
  logs: ProgressLog[],
  days: DayKey[],
  timeZone = PATIENT_TIME_ZONE,
): DayPlan[] {
  const doneByDay = itemsDoneByDay(logs, timeZone)
  const active = activeDaySet(logs, timeZone)
  return days.map((day) => {
    const plannedIds = new Set<string>()
    for (const p of programs) if (isProgramPlannedOn(p, day)) p.itemIds.forEach((id) => plannedIds.add(id))
    const doneIds = doneByDay.get(day)
    let done = 0
    if (doneIds) for (const id of doneIds) if (plannedIds.has(id)) done++
    return { day, planned: plannedIds.size, done, active: active.has(day) }
  })
}

export type WeekAdherence = {
  done: number
  planned: number
  /** 0–100, null gdy w tym tygodniu nie ma jeszcze czego liczyć. */
  percent: number | null
  days: DayPlan[]
}

/**
 * Współpraca w bieżącym tygodniu (pon–nd) = wykonane / zaplanowane.
 *
 * Liczymy dni od poniedziałku do wczoraj w całości. Dzisiejszy dzień wchodzi
 * dopiero, gdy pacjent coś dziś zrobił — dzień się nie skończył, więc nie
 * karzemy rano za „0 z 16". Przez to wynik może tylko rosnąć w ciągu dnia.
 */
export function weeklyAdherence(
  programs: PlannedProgram[],
  logs: ProgressLog[],
  today: DayKey,
  timeZone = PATIENT_TIME_ZONE,
): WeekAdherence {
  const monday = startOfWeek(today)
  const week = Array.from({ length: 7 }, (_, i) => addDays(monday, i))
  const days = dayPlans(programs, logs, week, timeZone)

  // Programy „codziennie” (bez częstotliwości): jak dotąd, dzień po dniu do dziś.
  const daily = programs.filter((p) => !p.sessionsPerWeek)
  const dailyDays = daily.length === programs.length ? days : dayPlans(daily, logs, week, timeZone)
  let done = 0
  let planned = 0
  for (const d of dailyDays) {
    if (d.day > today) continue
    if (d.day === today && d.done === 0) continue
    done += d.done
    planned += d.planned
  }

  // Programy z częstotliwością (np. 3× w tygodniu): cel na cały tydzień = ćwiczenia × min(f, dni programu w tym tygodniu).
  // Wynik rośnie z każdą sesją, a nie spada w dni wolne od ćwiczeń.
  const doneByDay = itemsDoneByDay(logs, timeZone)
  for (const p of programs) {
    if (!p.sessionsPerWeek) continue
    const plannedDays = week.filter((d) => isProgramPlannedOn(p, d)).length
    const target = p.itemIds.length * Math.min(p.sessionsPerWeek, plannedDays)
    if (target === 0) continue
    const ids = new Set(p.itemIds)
    let got = 0
    for (const d of week) {
      if (d > today) continue
      for (const id of doneByDay.get(d) ?? []) if (ids.has(id)) got++
    }
    planned += target
    done += Math.min(got, target)
  }
  return { done, planned, percent: planned > 0 ? Math.round((done / planned) * 100) : null, days }
}

// ─── Kalendarz ───────────────────────────────────────────────────────────────

export type CalendarCell = {
  day: DayKey
  /** Dzień miesiąca, 1–31. */
  dayOfMonth: number
  active: boolean
  isToday: boolean
  isFuture: boolean
}

/**
 * Siatka ostatnich `weeks` tygodni (pon–nd), zakończona bieżącym tygodniem.
 * Zwraca wiersze po 7 dni, od najstarszego.
 */
export function activityCalendar(activeDays: Set<DayKey>, today: DayKey, weeks = 4): CalendarCell[][] {
  const first = addDays(startOfWeek(today), -7 * (weeks - 1))
  return Array.from({ length: weeks }, (_, w) =>
    Array.from({ length: 7 }, (_, d) => {
      const day = addDays(first, w * 7 + d)
      return {
        day,
        dayOfMonth: Number(day.slice(8, 10)),
        active: activeDays.has(day),
        isToday: day === today,
        isFuture: day > today,
      }
    }),
  )
}

// ─── Ból (VAS) ───────────────────────────────────────────────────────────────

export type PainPoint = { day: DayKey; value: number }

/** Średni ból po ćwiczeniach na dzień, z ostatnich `days` dni (dziś włącznie). */
export function painSeries(
  logs: ProgressLog[],
  today: DayKey,
  days = 28,
  timeZone = PATIENT_TIME_ZONE,
): PainPoint[] {
  const from = addDays(today, -(days - 1))
  const sums = new Map<DayKey, { sum: number; n: number }>()
  for (const l of logs) {
    if (l.painAfter === null || l.painAfter === undefined) continue
    const day = toDayKey(parseDbTimestamp(l.loggedAt), timeZone)
    if (day < from || day > today) continue
    const s = sums.get(day) ?? { sum: 0, n: 0 }
    s.sum += l.painAfter
    s.n++
    sums.set(day, s)
  }
  return [...sums.entries()]
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([day, { sum, n }]) => ({ day, value: Math.round((sum / n) * 10) / 10 }))
}

export type PainTrend = {
  direction: "down" | "up" | "stable" | "insufficient"
  /** Średnia z ostatnich 7 dni (lub null, gdy brak ocen). */
  recent: number | null
  /** Średnia z dni 8–28 wstecz (lub null). */
  earlier: number | null
  latest: PainPoint | null
}

/** Różnica średnich (w punktach VAS), poniżej której mówimy „bez zmian". */
export const PAIN_TREND_THRESHOLD = 1

/**
 * Porównuje średni ból z ostatniego tygodnia ze średnią z trzech tygodni
 * wcześniej. Wymaga ocen w obu okresach — inaczej „za mało danych".
 * To opis zapisanych ocen, nie ocena kliniczna.
 */
export function painTrend(series: PainPoint[], today: DayKey): PainTrend {
  const cut = addDays(today, -6)
  const recentPts = series.filter((p) => p.day >= cut)
  const earlierPts = series.filter((p) => p.day < cut)
  const mean = (pts: PainPoint[]) =>
    pts.length ? Math.round((pts.reduce((s, p) => s + p.value, 0) / pts.length) * 10) / 10 : null
  const recent = mean(recentPts)
  const earlier = mean(earlierPts)
  const latest = series.length ? series[series.length - 1] : null

  let direction: PainTrend["direction"] = "insufficient"
  if (recent !== null && earlier !== null) {
    const delta = recent - earlier
    direction = delta <= -PAIN_TREND_THRESHOLD ? "down" : delta >= PAIN_TREND_THRESHOLD ? "up" : "stable"
  }
  return { direction, recent, earlier, latest }
}
