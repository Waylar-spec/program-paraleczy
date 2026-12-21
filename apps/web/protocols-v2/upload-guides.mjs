// Wgrywa przewodniki PDF (upsert, te same adresy) i podpina brakujące do 1. fazy ścieżki.
import { createRequire } from "module"
import fs from "fs"
import path from "path"
const require = createRequire(process.cwd() + "/package.json")
const pg = require("pg")
const { createClient } = require("@supabase/supabase-js")
const DIR = path.resolve(process.cwd(), "../../PDF/przewodniki-v2")
const manifest = JSON.parse(fs.readFileSync(path.join(DIR, "manifest.json"), "utf8"))
const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } })
const c = new pg.Client({ connectionString: process.env.DATABASE_URL })
await c.connect()
const q = async (s, a) => (await c.query(s, a)).rows
let attached = 0
// Pliki idą po 6 naraz; wpisy w bazie niżej po kolei.
for (let i = 0; i < manifest.length; i += 6) {
  await Promise.all(manifest.slice(i, i + 6).map(async (m) => {
    const { error } = await sb.storage.from("education").upload(`przewodniki/${m.slug}.pdf`, fs.readFileSync(m.file), { contentType: "application/pdf", upsert: true })
    if (error) throw new Error(`${m.slug}: ${error.message}`)
  }))
}
for (const m of manifest) {
  const key = `przewodniki/${m.slug}.pdf`
  const url = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/education/${key}`
  const name = `Przewodnik — ${m.protocol}`
  let [row] = await q(`select id from educational_content where name = $1`, [name])
  if (!row) [row] = await q(`insert into educational_content (practitioner_id, name, type, file_url, body_part) select null, $1, 'pdf', $2, body_part from rehabilitation_protocols where name = $3 returning id`, [name, url, m.protocol])
  const [ph] = await q(`select f.id, f.template_id from protocol_phases f join rehabilitation_protocols p on p.id = f.protocol_id where p.name = $1 order by f."order" limit 1`, [m.protocol])
  if (!ph || !row) continue
  if (!(await q(`select 1 from program_template_content where template_id = $1 and content_id = $2`, [ph.template_id, row.id])).length) {
    await q(`insert into program_template_content (template_id, content_id, "order") values ($1,$2,0)`, [ph.template_id, row.id])
    await q(`insert into protocol_phase_content (phase_id, content_id, "order") values ($1,$2,0)`, [ph.id, row.id])
    attached++
  }
}
console.log(`Wgrano ${manifest.length} PDF, podpięto nowych: ${attached}`)
await c.end()
