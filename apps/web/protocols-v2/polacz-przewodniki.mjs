// Jeden PDF na problem: wgrywa połączone poradniki, nazywa je tak jak programy i podpina do faz i szablonów.
//   node protocols-v2/polacz-przewodniki.mjs KOPIA.json            -> tylko plan
//   node protocols-v2/polacz-przewodniki.mjs KOPIA.json --apply    -> zmiany (można powtórzyć)
//   node protocols-v2/polacz-przewodniki.mjs KOPIA.json --rollback -> przywraca wpisy i podpięcia z kopii
// KOPIA.json trzymaj poza repo (są w niej id programów pacjentów). Potrzebne NEXT_PUBLIC_SUPABASE_URL i SUPABASE_SECRET_KEY.
import { createClient } from "@supabase/supabase-js"
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs"
import { fileURLToPath } from "node:url"
import { slugify } from "./build-guides.mjs"
import { BEZ_PARY } from "./telefon-przewodniki.mjs"

const PDF = fileURLToPath(new URL("../../../PDF/edukacja-telefon/", import.meta.url))
const EDU = new URL("../edukacja/", import.meta.url)
const WERSJA = "?v=2" // nowy adres, żeby telefon nie pokazał starego pliku z pamięci
const RWA = "Rwa Kulszowa / Przepuklina Dysku Lędźwiowego"
const kreska = (s) => s.replace(/ — /g, " – ")
// Szablony spoza protokołów: fragment nazwy szablonu -> slugi PDF-ów.
const SZABLONY = [
  [/^Stożek rotatorów — /, ["stozek-rotatorow"]],
  [/^Hiperlordoza /, ["hiperlordoza"]],
  [/^Skolioza/, ["skolioza"]],
  [/^Ból łokcia — tenisiści i golfiści/, ["epikondyloza-boczna-lokiec-tenisisty", "lokiec-golfisty"]],
  [/^Epicondylitis boczna/, ["epikondyloza-boczna-lokiec-tenisisty"]],
  [/^Epicondylitis przyśrodkowa/, ["lokiec-golfisty"]],
  [/^Gonarthroza/, ["kolano-zwyrodnienie"]],
  [/^Rehabilitacja po urazie łąkotki/, ["lakotka"]],
  [/^Ostroga piętowa/, ["powiez-podeszwowa"]],
  [/^Cieśnia — F1/, ["ciesn-nadgarstka"]],
  [/^Discektomia — F4/, ["discektomia-ledzwiowa-post-op"]],
  [/^TEP Biodra — F4/, ["endoproteza-biodra-tep-dostep-tylny"]],
  [/^TKA Kolana — F4/, ["endoproteza-kolana"]],
  [/^Kręgozmyk — F4/, ["kregozmyk"]],
  [/^Niestabilność Barku/, ["niestabilnosc-barku-po-zwichnieciu"]],
  [/^NLBP faza 4/, ["bol-ledzwiowy"]],
  [/^NLBP szyja faza 4/, ["szyja-i-kark"]],
]
const LINKI = { patient_program_content: "program_id", program_template_content: "template_id", protocol_phase_content: "phase_id" }

const [kopiaPath, tryb] = process.argv.slice(2)
if (!kopiaPath || kopiaPath.startsWith("--")) throw new Error("podaj plik kopii")
const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const bezAuth = (u, o = {}) => { const headers = new Headers(o.headers); headers.delete("authorization"); return fetch(u, { ...o, headers }) }
const sb = createClient(url, process.env.SUPABASE_SECRET_KEY, { auth: { persistSession: false }, global: { fetch: bezAuth } })
const ok = ({ data, error }, co) => { if (error) throw new Error(`${co}: ${error.message}`); return data }
const wszystko = async (t, s = "*") => { const out = []; for (let i = 0; ; i += 1000) { const d = ok(await sb.from(t).select(s).order("id").range(i, i + 999), t); out.push(...d); if (d.length < 1000) return out } }

if (tryb === "--rollback") {
  const k = JSON.parse(readFileSync(kopiaPath, "utf8"))
  ok(await sb.from("educational_content").upsert(k.educational_content), "wpisy")
  for (const t of Object.keys(LINKI)) {
    const stare = new Set(k[t].map((r) => r.id)), nowe = (k.dodane[t] ?? []).filter((id) => !stare.has(id))
    if (k[t].length) ok(await sb.from(t).upsert(k[t]), t)
    if (nowe.length) ok(await sb.from(t).delete().in("id", nowe), t)
  }
  console.log("przywrócono z kopii"); process.exit(0)
}

const edu = await wszystko("educational_content")
const protokoly = await wszystko("rehabilitation_protocols", "id, name, protocol_phases(id, order, template_id)")
const szablony = await wszystko("program_templates", "id, name")
const linki = Object.fromEntries(await Promise.all(Object.keys(LINKI).map(async (t) => [t, await wszystko(t)])))

// PDF programu: pole `program` poradnika albo osobny przewodnik (BEZ_PARY).
const poradniki = new Map()
for (const f of readdirSync(EDU)) {
  const slug = f.match(/^telefon-(.+)\.mjs$/)?.[1]
  const d = slug && (await import(new URL(f, EDU).href)).default
  if (d?.program) poradniki.set(slug, d.program)
}
const adres = (slug) => `${url}/storage/v1/object/public/education/edukacja-telefon/${slug}.pdf`
const plan = protokoly.map((p) => {
  const osobny = BEZ_PARY.some((n) => p.name.includes(n))
  const pasuje = [...poradniki].filter(([, n]) => n === kreska(p.name) || n.split(" oraz ").includes(kreska(p.name))).map(([s]) => s)
  const slug = osobny ? slugify(p.name) : pasuje[0]
  if (!slug || (!osobny && pasuje.length !== 1)) throw new Error("brak PDF-a: " + p.name)
  if (!existsSync(`${PDF}${slug}.pdf`)) throw new Error("brak pliku: " + slug)
  const stary = edu.find((e) => e.name === `Przewodnik — ${p.name}`)
  const nowy = edu.find((e) => (e.file_url ?? "").split("?")[0] === adres(slug)) ?? (osobny ? stary : null)
  if (!nowy) throw new Error("brak wpisu: " + slug)
  return { p, slug, nowy, stary: stary && stary.id !== nowy.id ? stary : null, nazwa: `Przewodnik — ${slug === "rwa-kulszowa" ? RWA : p.name}` }
})
const cel = new Map(plan.filter((x) => x.stary).map((x) => [x.stary.id, x.nowy.id]))
const wpis = new Map(plan.map((x) => [x.slug, x]))
const uzyte = new Set(protokoly.flatMap((p) => p.protocol_phases.map((f) => f.template_id)))
const chce = { program_template_content: [], protocol_phase_content: [] }
for (const x of plan) for (const f of x.p.protocol_phases) {
  chce.protocol_phase_content.push([f.id, x.nowy.id])
  if (f.template_id) chce.program_template_content.push([f.template_id, x.nowy.id])
}
const bezPdf = []
for (const s of szablony.filter((s) => !uzyte.has(s.id))) {
  const slugi = SZABLONY.find(([re]) => re.test(s.name))?.[1]
  if (!slugi) { bezPdf.push(s.name); continue }
  console.log("szablon:", s.name, "->", slugi.map((x) => wpis.get(x).nazwa).join(" + "))
  for (const x of slugi) chce.program_template_content.push([s.id, wpis.get(x).nowy.id])
}
// Przepięcia: stary wpis -> nowy; gdy nowy już tam jest, stare podpięcie znika.
const przepnij = [], usun = [], dodaj = []
for (const [t, kol] of Object.entries(LINKI)) {
  const jest = new Set(linki[t].filter((l) => l.content_id && !cel.has(l.content_id)).map((l) => l[kol] + l.content_id))
  for (const l of linki[t].filter((l) => cel.has(l.content_id))) {
    const na = cel.get(l.content_id), klucz = l[kol] + na
    if (jest.has(klucz)) usun.push([t, l.id]); else { jest.add(klucz); przepnij.push([t, l.id, na]) }
  }
  for (const [id, na] of chce[t] ?? []) if (!jest.has(id + na)) { jest.add(id + na); dodaj.push([t, { [kol]: id, content_id: na, order: 0 }]) }
}
const ile = (a) => JSON.stringify(Object.fromEntries(Object.keys(LINKI).map((t) => [t, a.filter((x) => x[0] === t).length])))
for (const x of wpis.values()) console.log(`${x.nowy.name}  =>  ${x.nazwa}  [${x.slug}]`)
console.log(`programów ${plan.length}, PDF-ów ${wpis.size}, starych wpisów do usunięcia ${cel.size}, wpisów w bibliotece ${edu.length}`)
console.log("przepinam", ile(przepnij), "\nzdublowane podpięcia usuwam", ile(usun), "\ndodaję", ile(dodaj))
console.log("szablony bez PDF-a:", bezPdf.join(" | "))
if (tryb !== "--apply") { console.log("To był tylko plan."); process.exit(0) }

const kopia = existsSync(kopiaPath) ? JSON.parse(readFileSync(kopiaPath, "utf8")) : { educational_content: edu, ...linki, dodane: {} }
const zapisz = () => writeFileSync(kopiaPath, JSON.stringify(kopia))
zapisz()
for (const slug of wpis.keys()) ok(await sb.storage.from("education").upload(`edukacja-telefon/${slug}.pdf`, readFileSync(`${PDF}${slug}.pdf`), { contentType: "application/pdf", upsert: true, cacheControl: "3600" }), slug)
for (const x of wpis.values()) ok(await sb.from("educational_content").update({ name: x.nazwa, file_url: adres(x.slug) + WERSJA }).eq("id", x.nowy.id), x.slug)
for (const [t, id, na] of przepnij) ok(await sb.from(t).update({ content_id: na }).eq("id", id), t)
for (const [t, r] of dodaj) { const [n] = ok(await sb.from(t).insert(r).select("id"), t); (kopia.dodane[t] ??= []).push(n.id); zapisz() }
for (const [t, id] of usun) ok(await sb.from(t).delete().eq("id", id), t)
// Stary wpis znika dopiero, gdy nic już do niego nie prowadzi.
for (const id of cel.keys()) {
  for (const t of Object.keys(LINKI)) if (ok(await sb.from(t).select("id").eq("content_id", id), t).length) throw new Error(`stary wpis ${id} nadal użyty w ${t}`)
  ok(await sb.from("educational_content").delete().eq("id", id), "usuwanie")
}
console.log("gotowe")
