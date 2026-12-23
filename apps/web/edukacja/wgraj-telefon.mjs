// Wgrywa poradniki na telefon do Supabase i podmienia pliki w bibliotece materiałów.
//   node --env-file=.env.local edukacja/wgraj-telefon.mjs              tylko plan, nic nie zmienia
//   node --env-file=.env.local edukacja/wgraj-telefon.mjs --apply      wgraj i podmień
//   node --env-file=.env.local edukacja/wgraj-telefon.mjs --rollback   przywróć poprzednie nazwy i pliki, usuń dodane wpisy
// Pliki idą do nowego folderu education/edukacja-telefon/, więc stare PDF-y zostają. Materiał, który już jest w bibliotece,
// zachowuje id (przypisania pacjentów zostają), a zmienia się nazwa i adres pliku. Nowe tematy są dodawane.
// Kopia starych wartości: docs/audyt/edukacja-telefon-backup.json
import { readFileSync, writeFileSync, existsSync, readdirSync } from "node:fs"
import { fileURLToPath } from "node:url"
import { createClient } from "@supabase/supabase-js"
import { DOCS } from "./teksty.mjs"
import { DOCS_2 } from "./teksty-2.mjs"
import { DOCS_3 } from "./teksty-3.mjs"

const PDF = fileURLToPath(new URL("../../../PDF/edukacja-telefon/", import.meta.url))
const TU = fileURLToPath(new URL("./", import.meta.url))
const KOPIA = fileURLToPath(new URL("../../../docs/audyt/edukacja-telefon-backup.json", import.meta.url))
const stare = new Map([...DOCS, ...DOCS_2, ...DOCS_3].map((d) => [d.slug, d]))
// Tematy bez starszej wersji w edukacja-v3: okolica ciała do filtra w bibliotece.
const OKOLICA = {
  "biodro-przod": "Biodro", "bol-glowy-szyjny": "Kręgosłup szyjny", "ciesn-nadgarstka": "Ręka / Nadgarstek", "endoproteza-kolana": "Kolano",
  hiperlordoza: "Kręgosłup lędźwiowy", kifoza: "Kręgosłup piersiowy", "kolano-zwyrodnienie": "Kolano", "koslawe-kolana": "Kolano",
  kregozmyk: "Kręgosłup lędźwiowy", "plaskostopie-dorosli": "Stopa / Kostka", "plaskostopie-dzieci": "Stopa / Kostka", "radikulopatia-szyjna": "Kręgosłup szyjny",
}

// Od 23.12.2026 PDF-y programów wgrywa protocols-v2/polacz-przewodniki.mjs. Ten skrypt przywróciłby stare wpisy.
if (!process.argv.includes("--mimo-to")) { console.log("Użyj protocols-v2/polacz-przewodniki.mjs"); process.exit(1) }
const url = process.env.NEXT_PUBLIC_SUPABASE_URL
// Klucz idzie tylko w nagłówku apikey: w chmurze podstawia go tam proxy, a drugi nagłówek z atrapą klucza by przeszkadzał.
const bezAuth = (u, o = {}) => { const headers = new Headers(o.headers); headers.delete("authorization"); return fetch(u, { ...o, headers }) }
const sb = createClient(url, process.env.SUPABASE_SECRET_KEY, { auth: { persistSession: false }, global: { fetch: bezAuth } })
const ok = ({ data, error }, co) => { if (error) throw new Error(`${co}: ${error.message}`); return data }
const kopia = existsSync(KOPIA) ? JSON.parse(readFileSync(KOPIA, "utf8")) : { zmienione: [], dodane: [] }
const zapisz = () => writeFileSync(KOPIA, JSON.stringify(kopia, null, 1))

if (process.argv.includes("--rollback")) {
  for (const r of kopia.zmienione) ok(await sb.from("educational_content").update({ name: r.name, file_url: r.file_url }).eq("id", r.id), r.name)
  // Dodany wpis usuwamy tylko wtedy, gdy nie jest nigdzie przypisany.
  for (const r of kopia.dodane) {
    const { error } = await sb.from("educational_content").delete().eq("id", r.id)
    if (error) console.log("zostaje (jest używany):", r.name)
  }
  console.log("przywrócono:", kopia.zmienione.length)
  process.exit(0)
}

const slugi = readdirSync(TU).map((f) => f.match(/^telefon-(.+)\.mjs$/)?.[1]).filter(Boolean)
const plan = []
for (const slug of slugi) {
  const { default: d } = await import(`./telefon-${slug}.mjs`)
  const s = stare.get(slug), body_part = s?.body_part ?? OKOLICA[slug]
  if (!body_part) throw new Error(`${slug}: brak okolicy ciała`)
  if (!existsSync(`${PDF}${slug}.pdf`)) throw new Error(`${slug}: brak PDF-a`)
  const file_url = `${url}/storage/v1/object/public/education/edukacja-telefon/${slug}.pdf`
  const rows = ok(await sb.from("educational_content").select("id, name, file_url").or([d.tytul, s?.name].filter(Boolean).map((n) => `name.eq.${JSON.stringify(n)}`).join(",")), slug)
  if (rows.length > 1) throw new Error(`${slug}: dwa materiały o tej nazwie`)
  if (s && !rows[0]) throw new Error(`${slug}: nie ma w bibliotece materiału „${s.name}”`)
  plan.push({ slug, name: d.tytul, body_part, file_url, row: rows[0] })
  console.log(rows[0] ? "podmiana:" : "nowy:    ", slug, rows[0] ? `„${rows[0].name}” → „${d.tytul}”` : `„${d.tytul}”`)
}
console.log(`razem ${plan.length}, podmian ${plan.filter((p) => p.row).length}, nowych ${plan.filter((p) => !p.row).length}`)
if (!process.argv.includes("--apply")) { console.log("To był tylko plan. Zmiany wprowadza --apply."); process.exit(0) }

for (const p of plan) ok(await sb.storage.from("education").upload(`edukacja-telefon/${p.slug}.pdf`, readFileSync(`${PDF}${p.slug}.pdf`), { contentType: "application/pdf", upsert: true, cacheControl: "3600" }), p.slug)
for (const p of plan) {
  if (p.row) {
    if (!kopia.zmienione.some((r) => r.id === p.row.id) && !kopia.dodane.some((r) => r.id === p.row.id)) { kopia.zmienione.push(p.row); zapisz() }
    ok(await sb.from("educational_content").update({ name: p.name, file_url: p.file_url }).eq("id", p.row.id), p.slug)
  } else {
    const [r] = ok(await sb.from("educational_content").insert({ practitioner_id: null, name: p.name, type: "pdf", file_url: p.file_url, body_part: p.body_part }).select("id, name"), p.slug)
    kopia.dodane.push(r); zapisz()
  }
  console.log("gotowe:", p.slug)
}
