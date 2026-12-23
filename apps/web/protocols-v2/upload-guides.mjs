// Wgrywa przewodniki PDF z manifest.json (upsert, te same adresy) i podpina brakujące:
//  - do 1. fazy ścieżki, a po operacjach (przewodnik z tabelą „limits”) do każdej fazy,
//    bo taki pacjent często zaczyna od fazy 2 lub 3,
//  - do trwających programów pacjentów z tych faz.
//   node --env-file=.env.local protocols-v2/upload-guides.mjs
import { createRequire } from "module"
import fs from "fs"
import path from "path"
import { GUIDES } from "./guides.mjs"
// Od 23.12.2026 PDF-y programów wgrywa protocols-v2/polacz-przewodniki.mjs. Ten skrypt przywróciłby stare wpisy.
if (!process.argv.includes("--mimo-to")) { console.log("Użyj protocols-v2/polacz-przewodniki.mjs"); process.exit(1) }
const require = createRequire(process.cwd() + "/package.json")
const { createClient } = require("@supabase/supabase-js")
const DIR = path.resolve(process.cwd(), "../../PDF/przewodniki-v2")
const manifest = JSON.parse(fs.readFileSync(path.join(DIR, "manifest.json"), "utf8"))
const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } })
const ok = ({ data, error }, co) => { if (error) throw new Error(`${co}: ${error.message}`); return data }
// Pliki idą po 6 naraz; wpisy w bazie niżej po kolei.
for (let i = 0; i < manifest.length; i += 6) {
  await Promise.all(manifest.slice(i, i + 6).map(async (m) => {
    ok(await sb.storage.from("education").upload(`przewodniki/${m.slug}.pdf`, fs.readFileSync(path.join(DIR, `${m.slug}.pdf`)), { contentType: "application/pdf", upsert: true }), m.slug)
  }))
}
const podepnij = async (tabela, kolumna, id, content_id) => {
  if (ok(await sb.from(tabela).select("id").eq(kolumna, id).eq("content_id", content_id), tabela).length) return 0
  ok(await sb.from(tabela).insert({ [kolumna]: id, content_id, order: 0 }), tabela)
  return 1
}
let fazy = 0, programy = 0
for (const m of manifest) {
  const name = `Przewodnik — ${m.protocol}`
  const p = ok(await sb.from("rehabilitation_protocols").select("body_part, protocol_phases(id, order, template_id)").eq("name", m.protocol).maybeSingle(), m.protocol)
  if (!p) continue
  let [row] = ok(await sb.from("educational_content").select("id").eq("name", name), name)
  if (!row) row = ok(await sb.from("educational_content").insert({ practitioner_id: null, name, type: "pdf", file_url: `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/education/przewodniki/${m.slug}.pdf`, body_part: p.body_part }).select("id").single(), name)
  const poOperacji = !!GUIDES.find((g) => m.protocol.includes(g.match))?.limits
  for (const f of p.protocol_phases.sort((a, b) => a.order - b.order).slice(0, poOperacji ? undefined : 1)) {
    if (!f.template_id) continue
    await podepnij("program_template_content", "template_id", f.template_id, row.id)
    fazy += await podepnij("protocol_phase_content", "phase_id", f.id, row.id)
    for (const pp of ok(await sb.from("patient_programs").select("id").eq("template_id", f.template_id).eq("status", "active"), "programy")) programy += await podepnij("patient_program_content", "program_id", pp.id, row.id)
  }
}
console.log(`Wgrano ${manifest.length} PDF, podpięto do faz: ${fazy}, do trwających programów: ${programy}`)
