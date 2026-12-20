/**
 * Zaangażowanie PACJENTA (nie programu) — jedna definicja dla profilu, pulpitu,
 * alertów, raportów i portalu pacjenta.
 *
 * Dotąd liczyliśmy „wykonane ćwiczenia / zaplanowane ćwiczenia” zsumowane ze
 * wszystkich programów. Skutki:
 *  - dopisanie drugiego szablonu podwajało mianownik → 100% spadało do ~50%,
 *  - przejście na kolejną fazę zamykało program → liczenie startowało od zera,
 *  - duży program (16 ćwiczeń) ważył 4× więcej niż mały (4 ćwiczenia).
 *
 * Teraz jednostką jest DZIEŃ TRENINGOWY pacjenta:
 *  - Dzień jest w planie, gdy trwa jakikolwiek program z ćwiczeniami (start ≤ dzień ≤ koniec).
 *    Waga dnia = częstotliwość: codziennie = 1, 3× w tygodniu = 3/7 (bierzemy najczęstszy program).
 *  - Wykonanie dnia (0–1) = najlepszy program tego dnia: ile jego ćwiczeń zrobiono / ile ma.
 *    Liczą się też logi z programu już zamkniętego (pacjent dokańcza poprzednią fazę).
 *    Drugi program nie zaniża wyniku — kto robi pełną sesję jednego programu, ma pełny dzień.
 *  - W każdym tygodniu (pon–nd) wykonanie nie przekracza planu, więc 7 sesji przy planie 3×
 *    nie „nadrabia” pustego tygodnia obok.
 *  - Dziś wchodzi do wyniku dopiero, gdy pacjent dziś coś zrobił (dzień się nie skończył).
 */
import { addDays, weekStart, type DayKey } from "./adherence"

export interface EngagementProgram {
  id: string
  /** Pierwszy dzień planu (YYYY-MM-DD). */
  startDay: DayKey
  /** Ostatni dzień planu włącznie; null = bezterminowo (do dziś). */
  endDay: DayKey | null
  /** Liczba ćwiczeń w programie. */
  itemCount: number
  /** Id pozycji — gdy podane, liczą się tylko logi tych pozycji. */
  itemIds?: string[]
  /** 1–7 albo null = codziennie. */
  sessionsPerWeek: number | null
}

export interface EngagementLog {
  programId: string
  itemId: string | null
  day: DayKey
  /** 0–1 (częściowe serie); domyślnie 1. */
  credit?: number
}

export interface EngagementResult {
  /** Dni treningowe w planie (ważone częstotliwością). */
  planned: number
  /** Dni zrobione (z częściowym zaliczeniem). */
  done: number
  /** 0–100 albo null, gdy w oknie nie było planu. */
  pct: number | null
  /** Dni z jakąkolwiek aktywnością w oknie. */
  activeDays: number
}

export interface EngagementDay {
  day: DayKey
  /** Waga dnia w planie (0 = brak planu). */
  share: number
  /** Wykonanie 0–1. */
  credit: number
  /** Czy dzień wchodzi do wyniku (minął albo dziś już ćwiczono). */
  evaluated: boolean
  active: boolean
}

const shareOf = (p: EngagementProgram) => {
  const f = p.sessionsPerWeek
  return f && f >= 1 && f <= 7 ? f / 7 : 1
}

/** Dzień po dniu: plan, wykonanie, czy oceniany. */
export function engagementDays(
  programs: EngagementProgram[],
  logs: EngagementLog[],
  from: DayKey,
  to: DayKey,
  today: DayKey,
): EngagementDay[] {
  const withItems = programs.filter((p) => p.itemCount > 0)
  const itemSets = new Map(withItems.map((p) => [p.id, p.itemIds ? new Set(p.itemIds) : null]))

  // (program, dzień) → najlepsze zaliczenie per ćwiczenie
  const credit = new Map<string, Map<string, number>>()
  const activeDays = new Set<DayKey>()
  for (const l of logs) {
    if (l.day < from || l.day > to) continue
    activeDays.add(l.day)
    if (!itemSets.has(l.programId) || !l.itemId) continue
    const items = itemSets.get(l.programId)
    if (items && !items.has(l.itemId)) continue
    const k = `${l.programId}|${l.day}`
    let m = credit.get(k)
    if (!m) credit.set(k, (m = new Map()))
    m.set(l.itemId, Math.max(m.get(l.itemId) ?? 0, Math.max(0, Math.min(1, l.credit ?? 1))))
  }

  const out: EngagementDay[] = []
  const last = to < today ? to : today
  for (let d = from; d <= last; d = addDays(d, 1)) {
    let share = 0
    for (const p of withItems) {
      if (p.startDay > d) continue
      if (p.endDay && p.endDay < d) continue
      share = Math.max(share, shareOf(p))
    }
    let best = 0
    for (const p of withItems) {
      const m = credit.get(`${p.id}|${d}`)
      if (!m) continue
      let sum = 0
      for (const v of m.values()) sum += v
      best = Math.max(best, sum / p.itemCount)
    }
    const active = activeDays.has(d)
    out.push({ day: d, share, credit: Math.min(1, best), evaluated: d < today || active, active })
  }
  return out
}

/** Wynik zbiorczy w oknie [from, to] (to przycinane do dziś). */
export function patientEngagement(
  programs: EngagementProgram[],
  logs: EngagementLog[],
  from: DayKey,
  to: DayKey,
  today: DayKey,
): EngagementResult {
  const days = engagementDays(programs, logs, from, to, today)
  const weeks = new Map<DayKey, { planned: number; done: number }>()
  let activeDays = 0
  for (const d of days) {
    if (d.active) activeDays++
    if (!d.evaluated || d.share <= 0) continue
    const k = weekStart(d.day)
    const w = weeks.get(k) ?? { planned: 0, done: 0 }
    w.planned += d.share
    w.done += d.credit
    weeks.set(k, w)
  }
  let planned = 0
  let done = 0
  for (const w of weeks.values()) {
    planned += w.planned
    done += Math.min(w.done, w.planned)
  }
  planned = Math.round(planned * 10) / 10
  done = Math.round(done * 10) / 10
  return { planned, done, pct: planned > 0 ? Math.round(Math.min(1, done / planned) * 100) : null, activeDays }
}
