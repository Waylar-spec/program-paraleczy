// Porządek w szablonach spoza protokołów: usuwa stare i zdublowane, a pozostałym daje przewodnik.
//   node protocols-v2/przewodniki-szablonow.mjs KOPIA.json            -> tylko plan
//   node protocols-v2/przewodniki-szablonow.mjs KOPIA.json --apply    -> zmiany (można powtórzyć)
//   node protocols-v2/przewodniki-szablonow.mjs KOPIA.json --rollback -> przywraca z kopii
// KOPIA.json trzymaj poza repo (są w niej id programów pacjentów).
import { createClient } from "@supabase/supabase-js"
import { existsSync, readFileSync, writeFileSync } from "node:fs"
import { fileURLToPath } from "node:url"

const PDF = fileURLToPath(new URL("../../../PDF/edukacja-telefon/", import.meta.url))
const STARE = [
  /^Discektomia — F4: Powrót do pełnej aktywności$/, /^Kręgozmyk — F4: Program utrzymania$/, /^Skolioza — Stabilizacja i Korekcja 4$/,
  /^TEP Biodra — F4: Pełna aktywność$/, /^TKA Kolana — F4: Pełna aktywność$/, /^NLBP faza 4$/, /^NLBP szyja faza 4$/, /^Niestabilność Barku \/ Po Zwichnięciu 4$/,
  /^Cieśnia — F1: Odciążenie i mobilizacja$/, /^Stożek rotatorów — /, /^Ból łokcia — tenisiści i golfiści$/, /^Epicondylitis /,
  /^Hiperlordoza /, /^Skolioza (łagodna|umiarkowana) /, /^Skolioza — ćwiczenia korekcyjne \(Schroth\)$/, /^Ostroga piętowa /, /^Gonarthroza — /, /^Rehabilitacja po urazie łąkotki$/,
]
const ILE_STARYCH = 29
// slug PDF-a, nazwa w bibliotece, szablony spoza protokołów
const NOWE = [
  ["parkinson", "Przewodnik — Parkinson (Moduł A i B)", /^Parkinson — /],
  ["sm", "Przewodnik — SM (Moduł A i B)", /^SM — /],
  ["cpps", "Przewodnik — CPPS (Ból Miednicy)", /^CPPS$/],
  ["silownia", "Przewodnik — Rozszerzenie Siłownia", /^Rozszerzenie siłownia — /],
  ["cwiczenia-ogolne", "Przewodnik — Ćwiczenia Ogólne", /ćwiczenia ogólne$|^Kręgosłup piersiowy — mobilizacja|^Całe ciało — rozruch/],
]
// gotowe PDF-y dopięte tam, gdzie pasują
const DO_SZABLONOW = [["neuropatia", /^Neurodynamika — /], ["oddech", /^CPPS$|^SM — /], ["stres-i-bol", /^CPPS$/]]
const DO_PROTOKOLOW = [
  ["dieta-po-urazie", /^Discektomia|^Endoproteza|^Po Artroskopii|^Po Rekonstrukcji ACL|^Zerwanie Ścięgna|^Złamanie/, "pierwsza"],
  ["powrot-do-sportu", /ACL|^Zerwanie Ścięgna/, "ostatnia"],
]
const DZIECI = ["program_template_items", "program_template_content", "program_template_surveys", "program_template_supplements"]

const [kopiaPath, tryb] = process.argv.slice(2)
if (!kopiaPath || kopiaPath.startsWith("--")) throw new Error("podaj plik kopii")
const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const bezAuth = (u, o = {}) => { const headers = new Headers(o.headers); headers.delete("authorization"); return fetch(u, { ...o, headers }) }
const sb = createClient(url, process.env.SUPABASE_SECRET_KEY, { auth: { persistSession: false }, global: { fetch: bezAuth } })
const ok = ({ data, error }, co) => { if (error) throw new Error(`${co}: ${error.message}`); return data }
const wszystko = async (t, s = "*") => { const out = []; for (let i = 0; ; i += 1000) { const d = ok(await sb.from(t).select(s).order("id").range(i, i + 999), t); out.push(...d); if (d.length < 1000) return out } }

if (tryb === "--rollback") {
  const k = JSON.parse(readFileSync(kopiaPath, "utf8"))
  for (const t of ["protocol_phase_content", "program_template_content", "educational_content"]) if (k.dodane[t]?.length) ok(await sb.from(t).delete().in("id", k.dodane[t]), t)
  for (const t of ["program_templates", ...DZIECI]) if (k[t].length) ok(await sb.from(t).upsert(k[t]), t)
  for (const p of k.patient_programs) ok(await sb.from("patient_programs").update({ template_id: p.template_id }).eq("id", p.id), "programy")
  console.log("przywrócono z kopii"); process.exit(0)
}

const szablony = await wszystko("program_templates")
const protokoly = await wszystko("rehabilitation_protocols", "id, name, protocol_phases(id, order, template_id)")
const wFazach = new Set(protokoly.flatMap((p) => p.protocol_phases.map((f) => f.template_id)))
const poza = szablony.filter((s) => !wFazach.has(s.id))
const stare = poza.filter((s) => STARE.some((re) => re.test(s.name)))
if (![0, ILE_STARYCH].includes(stare.length)) throw new Error(`znaleziono ${stare.length} starych szablonów zamiast ${ILE_STARYCH}`)
const zostaja = poza.filter((s) => !stare.includes(s)), idStare = stare.map((s) => s.id)
const dzieci = {}
for (const t of DZIECI) dzieci[t] = (await wszystko(t)).filter((r) => idStare.includes(r.template_id))
const programy = (await wszystko("patient_programs", "id, template_id, status")).filter((p) => idStare.includes(p.template_id))
if (programy.some((p) => p.status === "active")) throw new Error("stary szablon ma aktywnego pacjenta")
console.log("usuwam:\n  " + stare.map((s) => s.name).join("\n  "))
console.log("zostaje poza protokołami:", zostaja.length, "| programy w historii:", programy.length, "| powiązania:", DZIECI.map((t) => `${t} ${dzieci[t].length}`).join(", "))

const edu = await wszystko("educational_content")
const adres = (slug) => `${url}/storage/v1/object/public/education/edukacja-telefon/${slug}.pdf`
const wpis = (slug) => edu.find((e) => (e.file_url ?? "").split("?")[0] === adres(slug))
const wzor = wpis("neuropatia")
const linkiT = [], linkiF = []
for (const [slug, , re] of NOWE) for (const s of zostaja.filter((s) => re.test(s.name))) linkiT.push([slug, s.id, s.name])
for (const [slug, re] of DO_SZABLONOW) for (const s of zostaja.filter((s) => re.test(s.name))) linkiT.push([slug, s.id, s.name])
for (const [slug, re, ktora] of DO_PROTOKOLOW) for (const p of protokoly.filter((p) => re.test(p.name))) {
  const fazy = [...p.protocol_phases].sort((a, b) => a.order - b.order), f = ktora === "pierwsza" ? fazy[0] : fazy.at(-1)
  linkiF.push([slug, f.id]); linkiT.push([slug, f.template_id, `${p.name} (${ktora} faza)`])
}
for (const [slug, , n] of linkiT) console.log(`${slug} -> ${n}`)
const bez = zostaja.filter((s) => !linkiT.some((l) => l[1] === s.id)); if (bez.length) throw new Error("bez PDF-a: " + bez.map((s) => s.name))
if (tryb !== "--apply") { console.log("To był tylko plan."); process.exit(0) }

const kopia = existsSync(kopiaPath) ? JSON.parse(readFileSync(kopiaPath, "utf8")) : { program_templates: stare, ...dzieci, patient_programs: programy, dodane: {} }
const zapisz = () => writeFileSync(kopiaPath, JSON.stringify(kopia))
zapisz()
const dodaj = async (t, r) => { const [n] = ok(await sb.from(t).insert(r).select("id"), t); (kopia.dodane[t] ??= []).push(n.id); zapisz(); return n.id }
// Program z historii pacjenta zostaje, traci tylko wskazanie na usunięty szablon.
for (const p of programy) ok(await sb.from("patient_programs").update({ template_id: null }).eq("id", p.id), "programy")
if (idStare.length) {
  for (const t of DZIECI) ok(await sb.from(t).delete().in("template_id", idStare), t)
  ok(await sb.from("program_templates").delete().in("id", idStare), "szablony")
}
const id = Object.fromEntries([...DO_SZABLONOW, ...DO_PROTOKOLOW].map(([s]) => [s, wpis(s).id]))
for (const [slug, name] of NOWE) {
  ok(await sb.storage.from("education").upload(`edukacja-telefon/${slug}.pdf`, readFileSync(`${PDF}${slug}.pdf`), { contentType: "application/pdf", upsert: true, cacheControl: "3600" }), slug)
  id[slug] = wpis(slug)?.id ?? await dodaj("educational_content", { practitioner_id: wzor.practitioner_id, type: wzor.type, name, file_url: adres(slug) })
}
const dopnij = async (t, kol, lista) => {
  const jest = new Set((await wszystko(t)).map((r) => r[kol] + r.content_id))
  for (const [slug, cel] of lista) if (!jest.has(cel + id[slug])) { jest.add(cel + id[slug]); await dodaj(t, { [kol]: cel, content_id: id[slug], order: 1 }) }
}
await dopnij("program_template_content", "template_id", linkiT)
await dopnij("protocol_phase_content", "phase_id", linkiF)
console.log("gotowe")
