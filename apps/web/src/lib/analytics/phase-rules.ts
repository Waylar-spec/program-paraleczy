// Czysty parser tekstu zasad fazy (bez dostępu do bazy), żeby mogły go używać
// też komponenty klienckie — np. okienko „Po co ta faza?” w programie pacjenta.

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

// ─── Zasady jako sekcje (wydruk) ──────────────────────────────────────────────

export type PhaseSection = {
  title: string | null
  kind: "rules" | "criteria" | "alarm"
  items: string[]
}

const KEEP_UPPER = new Set(["PRICE", "ACL", "PCL", "MCL", "TKA", "TEP", "RTG", "RTM", "HSR", "PFP", "LCS"])

/** „KRYTERIA PRZEJŚCIA DO FAZY 2” → „Kryteria przejścia do fazy 2”; skróty zostają. */
function calmTitle(raw: string): string {
  const words = raw.replace(/:\s*$/, "").trim().split(/\s+/).map((w) => {
    const bare = w.replace(/[^\p{L}]/gu, "")
    return bare.length > 1 && bare === bare.toLocaleUpperCase("pl-PL") && !KEEP_UPPER.has(bare) ? w.toLocaleLowerCase("pl-PL") : w
  }).join(" ").replace(/alfredson/g, "Alfredson")
  return words.charAt(0).toLocaleUpperCase("pl-PL") + words.slice(1)
}

function sectionKind(title: string): PhaseSection["kind"] {
  if (/^kryteri/i.test(title)) return "criteria"
  if (/alarm|pilnie|natychmiast|napisz do mnie/i.test(title)) return "alarm"
  return "rules"
}

/** Cały tekst zasad fazy podzielony na sekcje, bez gubienia żadnej linii. */
export function phaseSections(rules: string | null | undefined): PhaseSection[] {
  const out: PhaseSection[] = []
  const open = (title: string | null) => {
    out.push({ title, kind: title ? sectionKind(title) : "rules", items: [] })
    return out[out.length - 1]
  }
  for (const raw of (rules ?? "").split("\n")) {
    const line = raw.trim()
    if (!line) continue
    const text = line.replace(/^[\s•·\-–—*]+/, "").replace(/^\p{Extended_Pictographic}\uFE0F?\s*/u, "").replace(/[\s✓✔]+$/u, "").trim()
    if (!text) continue
    const bullet = /^[•·\-–—*]/.test(line)
    const pictured = /^\p{Extended_Pictographic}/u.test(line)
    // „UNIKAJ: głęboki przysiad…” — nagłówek i treść w jednej linii.
    const inline = bullet ? null : text.match(/^([\p{Lu}\d /(),–-]{4,}):\s+(.+)$/u)
    if (inline) {
      open(calmTitle(inline[1])).items.push(...inline[2].split(/\s·\s/).map((x) => x.trim()).filter(Boolean))
    } else if (!bullet && (/^NAPISZ DO MNIE/.test(text) || (/^[⚠🚨]/u.test(line) && /\.$/.test(text)))) {
      // Całe zdanie ostrzeżenia, nie nagłówek — trafia do alarmów.
      let alarm = out.find((x) => x.kind === "alarm")
      if (!alarm) out.unshift((alarm = { title: "Sygnały alarmowe", kind: "alarm", items: [] }))
      alarm.items.push(text.replace(/^NAPISZ DO MNIE,?\s*(gdy|jeśli)?\s*(poczujesz\s+)?/, ""))
    } else if (!bullet && !/\.$/.test(text) && (pictured || /:$/.test(text))) {
      open(calmTitle(text))
    } else {
      (out[out.length - 1] ?? open(null)).items.push(text)
    }
  }
  // Nagłówek bez punktów („W drugiej połowie fazy:” tuż przed „Uwaga”) dokleja się do następnej sekcji.
  return out.flatMap((x, i) => {
    if (x.items.length > 0) return [x]
    const next = out[i + 1]
    if (next?.title && x.title) next.title = `${x.title}: ${next.title.charAt(0).toLocaleLowerCase("pl-PL")}${next.title.slice(1)}`
    else if (next) next.title = x.title
    return []
  })
}
