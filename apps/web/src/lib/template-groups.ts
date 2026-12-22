/** Grupowanie szablonów w programy z fazami: „Złamany nadgarstek” → faza 1–4. */

export type PhaseLink = { templateId: string; order: number; phaseName: string; protocolId: string; protocolName: string }

type Named = { id: string; name: string }
export type TemplatePhase<T> = { template: T; /** „Faza 2”, „Moduł A” */ label: string; /** Nazwa bez programu i numeru fazy, czasem pusta. */ title: string }
export type TemplateGroup<T> = { key: string; name: string; subtitle: string | null; phases: TemplatePhase<T>[] }
export type TemplateEntry<T> = { kind: "single"; template: T } | { kind: "group"; group: TemplateGroup<T> }

// „ACL · Faza 1 — Wyciszenie”, „Szycie łąkotki — F2: Powrót”, „NLBP szyi Etap 2”, „Parkinson — Moduł A: …”, „Hiperlordoza — korekta (Faza 1)”
const MARKER = /[\s·—–-]*\(?\b(faza|etap|moduł|f)\s*(\d|[A-D])(?![\p{L}\d])\)?[\s:·—–-]*/iu
// „Radikulopatia Szyjna 2”
const TRAILING = /\s+([1-9])$/

type Parsed = { base: string; unit: string; no: string; rest: string }

export function parsePhase(name: string): Parsed | null {
  const m = MARKER.exec(name)
  if (m && m.index > 0) {
    const base = name.slice(0, m.index).trim()
    return { base, unit: /moduł/i.test(m[1]) ? "Moduł" : "Faza", no: m[2].toUpperCase(), rest: name.slice(m.index + m[0].length).trim() }
  }
  const t = TRAILING.exec(name)
  return t ? { base: name.slice(0, t.index).trim(), unit: "Faza", no: t[1], rest: "" } : null
}

/** Ten sam program mimo odmiany („NLBP szyi” / „NLBP szyja”): porównujemy początki słów. */
const stem = (s: string) => s.toLowerCase().replace(/\(.*?\)/g, "").split(/[^\p{L}\d]+/u).filter(Boolean).map((w) => w.slice(0, 3)).join(" ")

/** „Faza 1 — Zamrażanie” → „Zamrażanie”, „(izometria, stan ostry)” → „Izometria, stan ostry”. */
function clean(title: string) {
  const s = title.replace(/^(faza|etap)\s*\d+\s*[:·—–-]\s*/i, "").replace(/^\((.*)\)$/, "$1")
  return s.charAt(0).toUpperCase() + s.slice(1)
}

export function groupTemplates<T extends Named>(templates: T[], links: PhaseLink[]): TemplateEntry<T>[] {
  const linkOf = new Map<string, PhaseLink>()
  for (const l of links) if (!linkOf.has(l.templateId)) linkOf.set(l.templateId, l)

  // Do którego protokołu należy dana nazwa; null = do kilku, więc nie zgadujemy.
  const protocolByStem = new Map<string, string | null>()
  for (const t of templates) {
    const link = linkOf.get(t.id), p = parsePhase(t.name)
    if (!link || !p) continue
    const s = stem(p.base), known = protocolByStem.get(s)
    protocolByStem.set(s, known === undefined || known === link.protocolId ? link.protocolId : null)
  }

  const members = new Map<string, T[]>()
  const keyOf = new Map<string, string>()
  for (const t of templates) {
    const p = parsePhase(t.name)
    const key = linkOf.get(t.id)?.protocolId ?? (p ? protocolByStem.get(stem(p.base)) ?? `nazwa:${stem(p.base)}` : null)
    if (!key) continue
    keyOf.set(t.id, key)
    members.set(key, [...(members.get(key) ?? []), t])
  }

  const out: TemplateEntry<T>[] = []
  const done = new Set<string>()
  for (const t of templates) {
    const key = keyOf.get(t.id)
    const list = key ? members.get(key)! : []
    if (!key || list.length < 2) { out.push({ kind: "single", template: t }); continue }
    if (done.has(key)) continue
    done.add(key)

    const phases = list.map((template) => {
      const p = parsePhase(template.name), link = linkOf.get(template.id)
      const no = link ? String(link.order) : p?.no ?? ""
      return { no, template, label: `${p?.unit ?? "Faza"} ${no}`.trim(), title: clean(p?.rest || link?.phaseName || "") }
    }).sort((a, b) => a.no.localeCompare(b.no, "pl", { numeric: true }))

    const protocolName = list.map((x) => linkOf.get(x.id)?.protocolName).find(Boolean) ?? null
    const bases = list.map((x) => parsePhase(x.name)?.base ?? x.name)
    const shared = bases.every((b) => b.toLowerCase() === bases[0].toLowerCase()) ? bases[0] : null
    const name = shared ?? protocolName ?? bases[0]
    out.push({
      kind: "group",
      group: { key, name, subtitle: protocolName && protocolName !== name ? protocolName : null, phases: phases.map(({ template, label, title }) => ({ template, label, title })) },
    })
  }
  return out
}
