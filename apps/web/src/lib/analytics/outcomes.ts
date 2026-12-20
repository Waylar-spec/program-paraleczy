/**
 * Miary wyników (outcomes) — czyste, typowane obliczenia bez dostępu do bazy.
 *
 * Dwa źródła danych:
 *  1. Ból po sesji: `patient_exercise_logs.pain_after` (0–10, NRS/VAS), agregowany dziennie.
 *  2. Kwestionariusze (PROMs): `patient_survey_responses.answers` + definicje pytań z `survey_questions`.
 *
 * Jak zapisywane są odpowiedzi (patrz components/surveys/SurveyForm.tsx):
 *  - `scale`            → liczba z zakresu min_value..max_value,
 *  - `multiple_choice`  → (min_value ?? 0) + indeks wybranej opcji,
 *  - `yesno`            → boolean, `text` → string (nie wchodzą do wyniku).
 * Dlatego punktację liczymy z indeksu opcji (wartość − min_value), a nie z surowej liczby —
 * to działa niezależnie od tego, jak ustawiono min_value w bazie.
 *
 * Progi MCID są przechowywane w `INSTRUMENTS` razem ze źródłem. Tylko dla instrumentów,
 * które istnieją w bazie. Skrócone/zmodyfikowane wersje (np. 10-pytaniowy KOOS) nie mają
 * zwalidowanego progu → `mcid: null` („brak progu”).
 */

// ─── Wspólne ──────────────────────────────────────────────────────────────────

/** Strefa czasowa, w której liczymy „dzień” (pacjenci ćwiczą w Polsce, logged_at jest w UTC). */
export const OUTCOMES_TIME_ZONE = "Europe/Warsaw"

const DAY_MS = 24 * 60 * 60 * 1000

const dayFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: OUTCOMES_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
})

/** ISO timestamp → lokalna data „YYYY-MM-DD” (Europe/Warsaw). */
export function localDay(iso: string): string {
  return dayFormatter.format(new Date(iso))
}

/** Liczba dni między dwiema datami „YYYY-MM-DD” (b − a). */
export function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / DAY_MS)
}

function addDays(day: string, n: number): string {
  return new Date(Date.parse(`${day}T00:00:00Z`) + n * DAY_MS).toISOString().slice(0, 10)
}

function mean(xs: number[]): number {
  return xs.reduce((s, x) => s + x, 0) / xs.length
}

export type Change = {
  /** current − baseline (w jednostkach skali) */
  points: number
  /** (current − baseline) / baseline × 100; null gdy baseline = 0 */
  pct: number | null
}

function change(baseline: number, current: number): Change {
  return {
    points: current - baseline,
    pct: baseline !== 0 ? ((current - baseline) / Math.abs(baseline)) * 100 : null,
  }
}

/** Kierunek oceny zmiany po uwzględnieniu, czy wyższy wynik jest lepszy. */
export type Verdict = "improved" | "worsened" | "stable" | "unknown"

// ─── 1. Ból po sesjach (pain_after) ───────────────────────────────────────────

export type PainLog = { loggedAt: string; painAfter: number | null }

export type DailyPain = {
  /** YYYY-MM-DD (Europe/Warsaw) */
  date: string
  mean: number
  max: number
  min: number
  /** liczba ocen tego dnia */
  n: number
}

export type PainWindow = {
  from: string
  to: string
  /** średnia ze średnich dziennych w oknie */
  mean: number
  /** liczba dni z oceną w oknie */
  days: number
}

export type PainSpike = {
  date: string
  /** maksymalna ocena tego dnia */
  value: number
  /** odniesienie: średnia z poprzednich dni */
  reference: number
}

/**
 * Próg klinicznie istotnej zmiany bólu w skali 0–10 (NRS/VAS).
 *
 * Źródło: Farrar JT i wsp., „Clinical importance of changes in chronic pain intensity
 * measured on an 11-point numerical pain rating scale”, Pain 2001;94(2):149–158 —
 * zmiana o ok. 2 punkty lub o ok. 30% odpowiadała ocenie pacjenta „wyraźna poprawa”.
 * Ten sam próg stosujemy symetrycznie dla pogorszenia.
 *
 * `minPointsForPct`: reguła procentowa jest liczona tylko, gdy zmiana bezwzględna ≥ 1 pkt —
 * przy niskim bólu wyjściowym (np. 1 → 0,6) sam procent byłby mylący.
 */
export const VAS_MCID = {
  points: 2,
  pct: 30,
  minPointsForPct: 1,
  source: "Farrar i wsp., Pain 2001;94:149–158 (≥2 pkt lub ≥30% w skali 0–10)",
} as const

/**
 * Heurystyka wykrywania skoków bólu (nie pochodzi z literatury — próg jest celowo
 * wyższy niż MCID, żeby oznaczać tylko wyraźne zaostrzenia):
 * skok = maks. ocena dnia ≥ średnia z poprzednich (do `lookbackDays` dni z oceną,
 * nie starszych niż `lookbackCalendarDays`, min. `minReferenceDays`) + `jumpPoints`.
 * Bez historii do porównania nie oznaczamy skoku — wysoki ból od początku to stan
 * wyjściowy, nie zaostrzenie (alerty o silnym bólu to osobny moduł).
 */
export const PAIN_SPIKE = {
  jumpPoints: 3,
  lookbackDays: 7,
  lookbackCalendarDays: 14,
  minReferenceDays: 2,
} as const

/** Okno (w dniach kalendarzowych) używane do wyliczenia bólu wyjściowego i obecnego. */
export const PAIN_WINDOW_DAYS = 7

export type PainStatus =
  /** brak ocen */
  | "empty"
  /** tylko jeden dzień z oceną — brak trendu */
  | "single"
  /** okres krótszy niż 2 × okno — zmiana jest liczona, ale na krótszych oknach */
  | "short"
  | "ok"

export type PainOutcome = {
  status: PainStatus
  days: DailyPain[]
  baseline: PainWindow | null
  current: PainWindow | null
  change: Change | null
  /** null = nie da się ocenić (za mało danych) */
  mcidReached: boolean | null
  verdict: Verdict
  spikes: PainSpike[]
}

/** Grupuje oceny bólu w dni (Europe/Warsaw): średnia, min, maks. Pomija puste i spoza 0–10. */
export function dailyPain(logs: PainLog[]): DailyPain[] {
  const byDay = new Map<string, number[]>()
  for (const l of logs) {
    const v = l.painAfter
    if (v === null || v === undefined || !Number.isFinite(v) || v < 0 || v > 10) continue
    const d = localDay(l.loggedAt)
    const arr = byDay.get(d) ?? []
    arr.push(v)
    byDay.set(d, arr)
  }
  return [...byDay.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, vs]) => ({ date, mean: mean(vs), max: Math.max(...vs), min: Math.min(...vs), n: vs.length }))
}

function windowStat(days: DailyPain[], from: string, to: string): PainWindow | null {
  const inside = days.filter((d) => d.date >= from && d.date <= to)
  if (!inside.length) return null
  return {
    from: inside[0].date,
    to: inside[inside.length - 1].date,
    mean: mean(inside.map((d) => d.mean)),
    days: inside.length,
  }
}

/** Skoki bólu — patrz `PAIN_SPIKE`. */
export function painSpikes(days: DailyPain[]): PainSpike[] {
  const out: PainSpike[] = []
  for (let i = 0; i < days.length; i++) {
    const day = days[i]
    const earliest = addDays(day.date, -PAIN_SPIKE.lookbackCalendarDays)
    const prev = days
      .slice(Math.max(0, i - PAIN_SPIKE.lookbackDays), i)
      .filter((d) => d.date >= earliest)
    const reference = prev.length >= PAIN_SPIKE.minReferenceDays ? mean(prev.map((d) => d.mean)) : null
    if (reference !== null && day.max - reference >= PAIN_SPIKE.jumpPoints) {
      out.push({ date: day.date, value: day.max, reference })
    }
  }
  return out
}

/** Czy zmiana bólu (niższy = lepszy) przekracza MCID — patrz `VAS_MCID`. */
export function vasMcidReached(baseline: number, current: number): boolean {
  const abs = Math.abs(current - baseline)
  if (abs >= VAS_MCID.points) return true
  if (baseline > 0 && abs >= VAS_MCID.minPointsForPct && (abs / baseline) * 100 >= VAS_MCID.pct) return true
  return false
}

/**
 * Pełna analiza bólu.
 *
 * Ból wyjściowy = średnia ze średnich dziennych z pierwszych `PAIN_WINDOW_DAYS` dni
 * (licząc od pierwszej oceny), ból obecny = to samo dla ostatnich `PAIN_WINDOW_DAYS` dni
 * (kończąc na ostatniej ocenie). Gdy cały okres jest krótszy niż 2 okna, okna są skracane
 * do połowy okresu, żeby się nie nakładały (status „short”).
 */
export function analyzePain(logs: PainLog[]): PainOutcome {
  const days = dailyPain(logs)
  const spikes = painSpikes(days)
  if (!days.length) {
    return { status: "empty", days, baseline: null, current: null, change: null, mcidReached: null, verdict: "unknown", spikes }
  }
  const first = days[0].date
  const last = days[days.length - 1].date
  const span = daysBetween(first, last) + 1
  if (days.length < 2) {
    const only = windowStat(days, first, last)
    return { status: "single", days, baseline: only, current: only, change: null, mcidReached: null, verdict: "unknown", spikes }
  }

  const win = Math.max(1, Math.min(PAIN_WINDOW_DAYS, Math.floor(span / 2)))
  const baseline = windowStat(days, first, addDays(first, win - 1))!
  const current = windowStat(days, addDays(last, -(win - 1)), last)!
  const ch = change(baseline.mean, current.mean)
  const reached = vasMcidReached(baseline.mean, current.mean)
  const verdict: Verdict = !reached ? "stable" : ch.points < 0 ? "improved" : "worsened"

  return {
    status: span >= 2 * PAIN_WINDOW_DAYS ? "ok" : "short",
    days,
    baseline,
    current,
    change: ch,
    mcidReached: reached,
    verdict,
    spikes,
  }
}

// ─── 2. Kwestionariusze (PROMs) ───────────────────────────────────────────────

export type Direction = "higher_better" | "lower_better" | "unknown"

export type QuestionDef = {
  id: string
  order: number
  type: "scale" | "text" | "yesno" | "multiple_choice" | string
  options: string[] | null
  min_value: number | null
  max_value: number | null
}

/** Odpowiedź na pytanie po normalizacji. */
export type ItemAnswer = {
  order: number
  type: QuestionDef["type"]
  /** surowa wartość liczbowa z `answers` */
  raw: number
  /** dla multiple_choice: indeks opcji (0 = pierwsza); dla scale: wartość surowa */
  index: number
  /** liczba opcji (multiple_choice) albo max − min + 1 (scale) */
  levels: number
}

export type Mcid = { value: number; source: string }

export type InstrumentConfig = {
  key: string
  /** Krótka nazwa do UI */
  label: string
  /** Dopasowanie do `surveys.name` */
  match: RegExp
  direction: Direction
  min: number
  max: number
  unit: string
  /** null = brak zwalidowanego progu („brak progu”) */
  mcid: Mcid | null
  /** Uwaga dla klinicysty (np. skrócona wersja, sposób punktacji) */
  note?: string
  /** Wynik z odpowiedzi; null gdy za mało odpowiedzi */
  score: (items: ItemAnswer[]) => number | null
}

/** Pytania liczbowe z wartością (bez tekstu i tak/nie). */
function numeric(items: ItemAnswer[], type?: string): ItemAnswer[] {
  return items.filter((i) => (type ? i.type === type : i.type === "multiple_choice" || i.type === "scale"))
}

/** Suma indeksów opcji (0 = pierwsza opcja), wymaga co najmniej `minAnswered` odpowiedzi. */
function sumIndex(items: ItemAnswer[], minAnswered: number): number | null {
  const mc = numeric(items, "multiple_choice")
  if (mc.length < minAnswered) return null
  return mc.reduce((s, i) => s + i.index, 0)
}

/** Średni indeks opcji (0..levels−1), wymaga `minAnswered` odpowiedzi. */
function meanIndex(items: ItemAnswer[], minAnswered: number): number | null {
  const mc = numeric(items, "multiple_choice")
  if (mc.length < minAnswered) return null
  return mean(mc.map((i) => i.index))
}


/** Suma punktów wg tabeli (pozycja pytania = order − 1, indeks opcji → punkty). Wymaga wszystkich pytań z tabeli. */
function pointsTable(items: ItemAnswer[], table: number[][]): number | null {
  let sum = 0
  for (let q = 0; q < table.length; q++) {
    const it = items.find((i) => i.order === q + 1 && i.type === "multiple_choice")
    if (!it) return null
    const pts = table[q][it.index]
    if (pts === undefined) return null
    sum += pts
  }
  return sum
}

/** Wartość skali dla pytania o danym `order` (1-based). */
function scaleAt(items: ItemAnswer[], order: number): number | null {
  const it = items.find((i) => i.order === order && i.type === "scale")
  return it ? it.raw : null
}

// Tabele punktów (indeks 0 = pierwsza, najlepsza opcja) — zgodne z protocols-v2/surveys.mjs.
const KUJALA_POINTS = [[5, 3, 0], [5, 3, 0], [5, 3, 2, 0], [10, 8, 5, 2, 0], [5, 4, 3, 2, 0], [10, 8, 6, 3, 0], [10, 7, 2, 0], [10, 8, 6, 4, 0], [10, 8, 6, 3, 0], [10, 8, 6, 4, 0], [10, 6, 4, 2, 0], [5, 3, 0], [5, 3, 0]]
const LYSHOLM_POINTS = [[5, 3, 0], [5, 2, 0], [15, 10, 6, 2, 0], [25, 20, 15, 10, 5, 0], [25, 20, 15, 10, 5, 0], [10, 6, 2, 0], [10, 6, 2, 0], [5, 4, 2, 0]]
const VISAP_Q7 = [10, 7, 4, 0]
const VISAP_Q8 = [30, 21, 20, 14, 14, 10, 10, 7, 7, 5, 4, 2, 0]

/**
 * Instrumenty obecne w bazie (globalne `surveys`, practitioner_id = NULL) — stan na 2026-12.
 * Kolejność ma znaczenie: pierwsze dopasowanie wygrywa (QuickDASH przed DASH).
 * Opcje we wszystkich wielokrotnych wyborach są ułożone od najlepszej do najgorszej
 * (wyjątek: VISA-A — od najgorszej do najlepszej).
 */
export const INSTRUMENTS: InstrumentConfig[] = [
  {
    key: "intake",
    label: "PSFS",
    match: /^Wywiad przed rozpocz/i,
    direction: "higher_better",
    min: 0,
    max: 10,
    unit: "pkt",
    mcid: { value: 2, source: "Stratford i wsp., Physiother Can 1995;47:258–263 (średnia PSFS, 2 pkt)" },
    note: "Wywiad wstępny; wynik = średnia z ocen dwóch czynności wskazanych przez pacjenta (PSFS).",
    score: (items) => {
      const a = scaleAt(items, 4)
      const b = scaleAt(items, 6)
      if (a === null) return null
      return b === null ? a : (a + b) / 2
    },
  },
  {
    key: "spadi",
    label: "SPADI",
    match: /^SPADI\b/i,
    direction: "lower_better",
    min: 0,
    max: 100,
    unit: "pkt",
    mcid: { value: 13, source: "Roy i wsp., Arthritis Rheum 2009;61:623–632 (MCID 8–13 pkt)" },
    score: (items) => {
      const xs = numeric(items, "scale")
      if (xs.length < 11) return null
      return mean(xs.map((i) => i.raw)) * 10
    },
  },
  {
    key: "visap",
    label: "VISA-P",
    match: /^VISA-?P\b/i,
    direction: "higher_better",
    min: 0,
    max: 100,
    unit: "pkt",
    mcid: { value: 13, source: "Hernandez-Sanchez i wsp., J Sci Med Sport 2014 (MCID ≈13 pkt; próg orientacyjny)" },
    score: (items) => {
      let sum = 0
      for (let o = 1; o <= 6; o++) {
        const v = scaleAt(items, o)
        if (v === null) return null
        sum += v
      }
      const q7 = items.find((i) => i.order === 7)
      const q8 = items.find((i) => i.order === 8)
      if (!q7 || !q8) return null
      return sum + (VISAP_Q7[q7.index] ?? 0) + (VISAP_Q8[q8.index] ?? 0)
    },
  },
  {
    key: "kujala",
    label: "Kujala",
    match: /^Kujala/i,
    direction: "higher_better",
    min: 0,
    max: 100,
    unit: "pkt",
    mcid: { value: 10, source: "Crossley i wsp., Arch Phys Med Rehabil 2004;85:815–822 (MCID 8–10 pkt)" },
    score: (items) => pointsTable(items, KUJALA_POINTS),
  },
  {
    key: "lysholm",
    label: "Lysholm",
    match: /^Lysholm/i,
    direction: "higher_better",
    min: 0,
    max: 100,
    unit: "pkt",
    mcid: { value: 10, source: "Briggs i wsp., Am J Sports Med 2009;37:890–897 (MDC ≈9–10 pkt po urazie ACL)" },
    score: (items) => pointsTable(items, LYSHOLM_POINTS),
  },
  {
    key: "aclrsi",
    label: "ACL-RSI",
    match: /^ACL-?RSI/i,
    direction: "higher_better",
    min: 0,
    max: 100,
    unit: "pkt",
    mcid: null,
    note: "Brak zwalidowanego MCID. Orientacyjnie: < 56 pkt po 6 mies. wiąże się z mniejszą szansą powrotu do sportu (Ardern 2013).",
    score: (items) => {
      const xs = numeric(items, "scale")
      if (xs.length < 10) return null
      return mean(xs.map((i) => i.raw)) * 10
    },
  },
  {
    key: "prtee",
    label: "PRTEE",
    match: /^PRTEE/i,
    direction: "lower_better",
    min: 0,
    max: 100,
    unit: "pkt",
    mcid: { value: 11, source: "Poltawski i Watson, Physiotherapy 2011;97:1–6 (11 pkt lub 37%)" },
    score: (items) => {
      const pain: number[] = []
      const fn: number[] = []
      for (const i of numeric(items, "scale")) (i.order <= 5 ? pain : fn).push(i.raw)
      if (pain.length < 5 || fn.length < 9) return null
      // Ból: suma (0–50). Funkcja: średnia × 10 elementów / 2 (0–50) — brakujące pytania zastępuje średnia.
      return pain.reduce((a, b) => a + b, 0) + (mean(fn) * 10) / 2
    },
  },
  {
    key: "bctq",
    label: "BCTQ-SSS",
    match: /^BCTQ/i,
    direction: "lower_better",
    min: 1,
    max: 5,
    unit: "pkt",
    mcid: { value: 1.14, source: "Ozyurekoglu i wsp., J Hand Surg Am 2006;31:733–738 (SSS 1,14 pkt)" },
    score: (items) => {
      const m = meanIndex(items, 10)
      return m === null ? null : m + 1
    },
  },
  {
    key: "vas",
    label: "VAS",
    match: /^VAS\b/i,
    direction: "lower_better",
    min: 0,
    max: 10,
    unit: "pkt",
    mcid: { value: VAS_MCID.points, source: VAS_MCID.source },
    score: (items) => {
      const s = numeric(items, "scale")[0]
      return s ? s.raw : null
    },
  },
  {
    key: "odi",
    label: "ODI",
    match: /^Oswestry/i,
    direction: "lower_better",
    min: 0,
    max: 100,
    unit: "%",
    mcid: { value: 10, source: "Ostelo i wsp., Spine 2008;33:90–94 (10 pkt %)" },
    note: "Wynik w % (suma / (5 × liczba odpowiedzi) × 100), jak w ODI 2.1.",
    score: (items) => {
      const mc = numeric(items, "multiple_choice")
      if (mc.length < 8) return null
      return (mc.reduce((s, i) => s + i.index, 0) / (5 * mc.length)) * 100
    },
  },
  {
    key: "oks",
    label: "OKS",
    match: /^Oxford Knee/i,
    direction: "higher_better",
    min: 0,
    max: 48,
    unit: "pkt",
    mcid: { value: 7, source: "Beard i wsp., J Clin Epidemiol 2015;68:73–79 (MIC 7 pkt)" },
    note: "Punktacja 4 (najlepiej) … 0 (najgorzej) na pytanie; w bazie opcja 1. = 0, więc odwracamy.",
    score: (items) => {
      const mc = numeric(items, "multiple_choice")
      if (mc.length < 11) return null
      // przeskalowanie na 12 pytań, gdy brak jednej odpowiedzi (dopuszczalne 1–2 braki)
      return (mc.reduce((s, i) => s + (4 - i.index), 0) / mc.length) * 12
    },
  },
  {
    key: "ohs",
    label: "OHS",
    match: /^Oxford Hip/i,
    direction: "lower_better",
    min: 12,
    max: 60,
    unit: "pkt",
    mcid: { value: 8, source: "Beard i wsp., J Clin Epidemiol 2015;68:73–79 (MIC 8 pkt)" },
    note: "Wersja 12–60 (niższy = lepszy), zgodnie z opisem ankiety w bibliotece.",
    score: (items) => {
      const mc = numeric(items, "multiple_choice")
      if (mc.length < 11) return null
      return (mc.reduce((s, i) => s + (i.index + 1), 0) / mc.length) * 12
    },
  },
  {
    key: "ndi",
    label: "NDI",
    match: /^NDI\b/i,
    direction: "lower_better",
    min: 0,
    max: 50,
    unit: "pkt",
    mcid: { value: 7.5, source: "Young i wsp., Spine J 2009;9:802–808 (7,5 pkt)" },
    score: (items) => sumIndex(items, 10),
  },
  {
    key: "faam",
    label: "FAAM",
    match: /^FAAM\b/i,
    direction: "higher_better",
    min: 0,
    max: 100,
    unit: "%",
    mcid: null,
    note: "Skrócona wersja (10 z 21 pytań ADL) — brak zwalidowanego progu. Pytanie o ogólną ocenę 0–100 nie wchodzi do wyniku.",
    score: (items) => {
      const mc = numeric(items, "multiple_choice")
      if (mc.length < 9) return null
      return (mc.reduce((s, i) => s + (4 - i.index), 0) / (4 * mc.length)) * 100
    },
  },
  {
    key: "phq9",
    label: "PHQ-9",
    match: /^PHQ-?9\b/i,
    direction: "lower_better",
    min: 0,
    max: 27,
    unit: "pkt",
    mcid: { value: 5, source: "Löwe i wsp., Med Care 2004;42:1194–1201 (5 pkt)" },
    score: (items) => sumIndex(items, 9),
  },
  {
    key: "gad7",
    label: "GAD-7",
    match: /^GAD-?7\b/i,
    direction: "lower_better",
    min: 0,
    max: 21,
    unit: "pkt",
    mcid: { value: 4, source: "Toussaint i wsp., J Affect Disord 2020;265:395–401 (4 pkt)" },
    score: (items) => sumIndex(items, 7),
  },
  {
    key: "koos",
    label: "KOOS",
    match: /^KOOS\b/i,
    direction: "higher_better",
    min: 0,
    max: 100,
    unit: "pkt",
    mcid: null,
    note: "Skrócona wersja (10 pytań, bez podskal) — brak zwalidowanego progu. Wynik = 100 − średnia × 25.",
    score: (items) => {
      const m = meanIndex(items, 8)
      return m === null ? null : 100 - m * 25
    },
  },
  {
    key: "hoos",
    label: "HOOS",
    match: /^HOOS\b/i,
    direction: "higher_better",
    min: 0,
    max: 100,
    unit: "pkt",
    mcid: null,
    note: "Skrócona wersja (10 pytań, bez podskal) — brak zwalidowanego progu. Wynik = 100 − średnia × 25.",
    score: (items) => {
      const m = meanIndex(items, 8)
      return m === null ? null : 100 - m * 25
    },
  },
  {
    key: "quickdash",
    label: "QuickDASH",
    match: /^QuickDASH\b/i,
    direction: "lower_better",
    min: 0,
    max: 100,
    unit: "pkt",
    mcid: { value: 8, source: "Mintken i wsp., J Shoulder Elbow Surg 2009;18:920–926 (8 pkt)" },
    note: "Wynik = (średnia odpowiedzi 1–5 − 1) × 25; wymaga ≥10 z 11 odpowiedzi.",
    score: (items) => {
      const m = meanIndex(items, 10)
      return m === null ? null : m * 25
    },
  },
  {
    key: "dash",
    label: "DASH",
    match: /^DASH\b/i,
    direction: "lower_better",
    min: 0,
    max: 100,
    unit: "pkt",
    mcid: null,
    note: "Wersja 11 z 30 pytań DASH — wynik liczony formułą DASH, ale bez zwalidowanego progu.",
    score: (items) => {
      const m = meanIndex(items, 10)
      return m === null ? null : m * 25
    },
  },
  {
    key: "visaa",
    label: "VISA-A",
    match: /^VISA-?A\b/i,
    direction: "higher_better",
    min: 0,
    max: 100,
    unit: "%",
    mcid: null,
    note: "Wersja w bazie ma inne odpowiedzi niż oryginał — wynik to % maksimum (przybliżenie), bez progu.",
    score: (items) => {
      const xs = numeric(items).filter((i) => i.levels > 1)
      if (xs.length < 7) return null
      return mean(xs.map((i) => i.index / (i.levels - 1))) * 100
    },
  },
]

/** Konfiguracja dla ankiet spoza listy (własne klinicysty): suma odpowiedzi liczbowych, kierunek nieznany. */
export const GENERIC_INSTRUMENT: InstrumentConfig = {
  key: "generic",
  label: "Suma",
  match: /.^/,
  direction: "unknown",
  min: 0,
  max: 0,
  unit: "pkt",
  mcid: null,
  note: "Własny kwestionariusz — suma odpowiedzi liczbowych; kierunek i próg nieznane.",
  score: (items) => {
    const xs = numeric(items)
    return xs.length ? xs.reduce((s, i) => s + i.raw, 0) : null
  },
}

export function instrumentFor(surveyName: string): InstrumentConfig {
  return INSTRUMENTS.find((i) => i.match.test(surveyName.trim())) ?? GENERIC_INSTRUMENT
}

/** answers + definicje pytań → znormalizowane odpowiedzi (pomija nienumeryczne i spoza zakresu). */
export function normalizeAnswers(answers: Record<string, unknown>, questions: QuestionDef[]): ItemAnswer[] {
  const out: ItemAnswer[] = []
  for (const q of [...questions].sort((a, b) => a.order - b.order)) {
    const v = answers[q.id]
    if (typeof v === "boolean" || v === null || v === undefined || v === "") continue
    const raw = typeof v === "number" ? v : Number(v)
    if (!Number.isFinite(raw)) continue
    if (q.type === "multiple_choice") {
      const levels = q.options?.length ?? 0
      const index = raw - (q.min_value ?? 0)
      if (levels && (index < 0 || index >= levels)) continue
      out.push({ order: q.order, type: q.type, raw, index, levels })
    } else if (q.type === "scale") {
      const min = q.min_value ?? 0
      const max = q.max_value ?? 10
      out.push({ order: q.order, type: q.type, raw, index: raw - min, levels: max - min + 1 })
    }
  }
  return out
}

export type SurveyResponseInput = {
  id: string
  survey_id: string
  answers: Record<string, unknown>
  completed_at: string
}

export type ScorePoint = {
  responseId: string
  /** ISO */
  completedAt: string
  /** YYYY-MM-DD (Europe/Warsaw) */
  date: string
  score: number
}

export type InstrumentOutcome = {
  surveyId: string
  surveyName: string
  instrument: Omit<InstrumentConfig, "score" | "match">
  /** chronologicznie; tylko odpowiedzi, dla których dało się policzyć wynik */
  points: ScorePoint[]
  /** odpowiedzi pominięte (za mało odpowiedzi do wyniku) */
  skipped: number
  baseline: ScorePoint | null
  latest: ScorePoint | null
  change: Change | null
  /** true/false gdy instrument ma próg i są ≥2 pomiary; null = brak progu lub za mało danych */
  mcidReached: boolean | null
  verdict: Verdict
}

/**
 * Ocena zmiany wyniku kwestionariusza.
 * Z progiem: improved/worsened tylko gdy |zmiana| ≥ MCID, w przeciwnym razie stable.
 * Bez progu: kierunek wg znaku zmiany (0 → stable); przy nieznanym kierunku → unknown.
 */
export function judgeChange(direction: Direction, ch: Change, mcid: Mcid | null): { verdict: Verdict; mcidReached: boolean | null } {
  if (direction === "unknown") return { verdict: "unknown", mcidReached: null }
  const better = direction === "higher_better" ? ch.points > 0 : ch.points < 0
  if (mcid) {
    const reached = Math.abs(ch.points) >= mcid.value
    return { verdict: !reached ? "stable" : better ? "improved" : "worsened", mcidReached: reached }
  }
  if (ch.points === 0) return { verdict: "stable", mcidReached: null }
  return { verdict: better ? "improved" : "worsened", mcidReached: null }
}

/**
 * Wyniki kwestionariuszy w czasie, osobno dla każdej ankiety.
 * Baseline = pierwszy policzalny wynik, latest = ostatni.
 */
export function analyzeQuestionnaires(
  responses: SurveyResponseInput[],
  surveys: Map<string, { name: string; questions: QuestionDef[] }>,
): InstrumentOutcome[] {
  const bySurvey = new Map<string, SurveyResponseInput[]>()
  for (const r of responses) {
    if (!surveys.has(r.survey_id)) continue
    const arr = bySurvey.get(r.survey_id) ?? []
    arr.push(r)
    bySurvey.set(r.survey_id, arr)
  }

  const out: InstrumentOutcome[] = []
  for (const [surveyId, rs] of bySurvey) {
    const survey = surveys.get(surveyId)!
    const cfg = instrumentFor(survey.name)
    const sorted = [...rs].sort((a, b) => a.completed_at.localeCompare(b.completed_at))
    const points: ScorePoint[] = []
    let skipped = 0
    for (const r of sorted) {
      const score = cfg.score(normalizeAnswers(r.answers ?? {}, survey.questions))
      if (score === null || !Number.isFinite(score)) {
        skipped++
        continue
      }
      points.push({ responseId: r.id, completedAt: r.completed_at, date: localDay(r.completed_at), score })
    }
    const baseline = points[0] ?? null
    const latest = points.length ? points[points.length - 1] : null
    let ch: Change | null = null
    let verdict: Verdict = "unknown"
    let mcidReached: boolean | null = null
    if (baseline && latest && points.length >= 2) {
      ch = change(baseline.score, latest.score)
      ;({ verdict, mcidReached } = judgeChange(cfg.direction, ch, cfg.mcid))
    }
    const { score: _score, match: _match, ...instrument } = cfg
    void _score
    void _match
    out.push({ surveyId, surveyName: survey.name, instrument, points, skipped, baseline, latest, change: ch, mcidReached, verdict })
  }
  // najpierw te z największą liczbą pomiarów, potem alfabetycznie
  return out.sort((a, b) => b.points.length - a.points.length || a.surveyName.localeCompare(b.surveyName, "pl"))
}

// ─── 3. Znaczniki (programy / fazy) ───────────────────────────────────────────

export type OutcomeMarker = {
  date: string
  label: string
  kind: "program" | "protocol"
}

/** Program, w którym zaczyna się okno bólu wyjściowego (najpóźniejszy start ≤ data, max 14 dni wcześniej). */
export function programAtBaseline(markers: OutcomeMarker[], baselineFrom: string): OutcomeMarker | null {
  const candidates = markers
    .filter((m) => m.date <= baselineFrom && daysBetween(m.date, baselineFrom) <= 14)
    .sort((a, b) => b.date.localeCompare(a.date))
  return candidates[0] ?? null
}

// ─── 4. Formatowanie i podsumowanie po polsku ─────────────────────────────────

const MINUS = "−"

/** 6 → „6”, 3.25 → „3,3”, −1.5 → „−1,5” */
export function fmtNum(x: number, digits = 1): string {
  const r = Math.round(x * 10 ** digits) / 10 ** digits
  const s = Math.abs(r).toLocaleString("pl-PL", { maximumFractionDigits: digits, minimumFractionDigits: 0 })
  return r < 0 ? `${MINUS}${s}` : s
}

/** Zmiana ze znakiem: „+2”, „−1,5”, „0” */
export function fmtSigned(x: number, digits = 1): string {
  const r = Math.round(x * 10 ** digits) / 10 ** digits
  if (r === 0) return "0"
  return r > 0 ? `+${fmtNum(r, digits)}` : fmtNum(r, digits)
}

export function fmtPct(pct: number): string {
  return `${fmtSigned(pct, 0)}%`
}

export function fmtDay(day: string): string {
  return new Date(`${day}T12:00:00Z`).toLocaleDateString("pl-PL", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })
}

/** Jedno zdanie o bólu, np. „Ból spadł z 6 do 3 (−50%) od rozpoczęcia programu „X” — zmiana klinicznie istotna.” */
export function painSentence(p: PainOutcome, markers: OutcomeMarker[] = []): string | null {
  if (p.status === "empty") return null
  if (p.status === "single" || !p.baseline || !p.current || !p.change) {
    return `Jedna ocena bólu (${fmtNum(p.days[0].mean)}/10, ${fmtDay(p.days[0].date)}) — za mało, by ocenić trend.`
  }
  const program = programAtBaseline(markers, p.baseline.from)
  const since = program
    ? program.kind === "protocol"
      ? `od rozpoczęcia protokołu „${program.label}”`
      : `od rozpoczęcia programu „${program.label}”`
    : `od ${fmtDay(p.baseline.from)}`
  const b = fmtNum(p.baseline.mean)
  const c = fmtNum(p.current.mean)
  const pct = p.change.pct !== null ? ` (${fmtPct(p.change.pct)})` : ""
  const rounded = Math.round(p.change.points * 10) / 10
  let core: string
  if (rounded < 0) core = `Ból spadł z ${b} do ${c}${pct} ${since}`
  else if (rounded > 0) core = `Ból wzrósł z ${b} do ${c}${pct} ${since}`
  else core = `Ból bez zmian (${b}) ${since}`
  const tail = p.mcidReached
    ? " — zmiana klinicznie istotna."
    : rounded !== 0
      ? " — poniżej progu istotności klinicznej."
      : "."
  const short = p.status === "short" ? " Krótki okres obserwacji — traktuj orientacyjnie." : ""
  return core + tail + short
}

/** Zdanie o kwestionariuszu, np. „ODI: 40 → 24% (−16 pkt) — poprawa ≥ MCID.” */
export function instrumentSentence(o: InstrumentOutcome): string | null {
  if (!o.baseline || !o.latest || !o.change) return null
  const unit = o.instrument.unit === "%" ? "%" : ""
  const delta = `${fmtSigned(o.change.points)} ${o.instrument.unit === "%" ? "pkt %" : "pkt"}`
  const head = `${o.instrument.key === "generic" ? o.surveyName : o.instrument.label}: ${fmtNum(o.baseline.score)}${unit} → ${fmtNum(o.latest.score)}${unit} (${delta})`
  switch (o.verdict) {
    case "improved":
      return `${head} — ${o.mcidReached ? "poprawa klinicznie istotna" : "poprawa (brak progu MCID)"}.`
    case "worsened":
      return `${head} — ${o.mcidReached ? "pogorszenie klinicznie istotne" : "pogorszenie (brak progu MCID)"}.`
    case "stable":
      return `${head} — ${o.mcidReached === false ? "zmiana poniżej progu MCID" : "bez zmian"}.`
    default:
      return `${head}.`
  }
}

/** „skok” / „skoki” / „skoków” */
export function plSpikes(n: number): string {
  if (n === 1) return "skok"
  const d = n % 10
  const t = n % 100
  return d >= 2 && d <= 4 && (t < 12 || t > 14) ? "skoki" : "skoków"
}

/** Krótkie podsumowanie (maks. 4 zdania): ból + kwestionariusze z ≥2 pomiarami + skoki. */
export function outcomesSummary(pain: PainOutcome, instruments: InstrumentOutcome[], markers: OutcomeMarker[] = []): string[] {
  const lines: string[] = []
  const ps = painSentence(pain, markers)
  if (ps) lines.push(ps)
  const recentSpikes = pain.spikes.filter(
    (s) => pain.days.length && daysBetween(s.date, pain.days[pain.days.length - 1].date) <= 14,
  )
  if (recentSpikes.length) {
    const last = recentSpikes[recentSpikes.length - 1]
    lines.push(
      recentSpikes.length === 1
        ? `Skok bólu do ${fmtNum(last.value)}/10 (${fmtDay(last.date)}) w ostatnich 2 tygodniach.`
        : `${recentSpikes.length} ${plSpikes(recentSpikes.length)} bólu w ostatnich 2 tygodniach (ostatni: ${fmtNum(last.value)}/10, ${fmtDay(last.date)}).`,
    )
  }
  for (const o of instruments) {
    if (lines.length >= 4) break
    const s = instrumentSentence(o)
    if (s) lines.push(s)
  }
  return lines
}
