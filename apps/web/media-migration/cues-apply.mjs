// Uploads generated voice cues to Supabase storage (exercise-media/cues/<slug>.mp3)
// and points exercises.audio_cue_url at them.
//   node --env-file=.env.local media-migration/cues-apply.mjs <mp3-dir>   apply
//   node --env-file=.env.local media-migration/cues-apply.mjs --rollback  restore old values
import { readFileSync, writeFileSync, existsSync } from "node:fs"
import { fileURLToPath } from "node:url"
import { createClient } from "@supabase/supabase-js"
import pg from "pg"

const here = fileURLToPath(new URL(".", import.meta.url))
const backupPath = here + "../../../docs/audyt/cues-backup.json"
const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY)
const db = new pg.Client({ connectionString: process.env.DATABASE_URL }); await db.connect()
const q = async (s, a) => (await db.query(s, a)).rows
const publicUrl = (slug) => `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/exercise-media/cues/${slug}.mp3`

if (process.argv[2] === "--rollback") {
  const backup = JSON.parse(readFileSync(backupPath, "utf8"))
  for (const r of backup) await q("update exercises set audio_cue_url = $1 where id = $2", [r.audio_cue_url, r.id])
  console.log("przywrócono", backup.length)
  await db.end(); process.exit(0)
}

const dir = process.argv[2]
const cues = JSON.parse(readFileSync(here + "cues-pl.json", "utf8"))
const rows = await q("select id::text, name, audio_cue_url from exercises")
const byPrefix = (p) => { const m = rows.filter((r) => r.id.startsWith(p)); if (m.length !== 1) throw new Error(`prefix ${p}: ${m.length}`); return m[0] }

const targets = cues.flatMap((c) => c.ids.map((p) => ({ ...byPrefix(p), slug: c.slug })))
if (!existsSync(backupPath)) writeFileSync(backupPath, JSON.stringify(targets.map(({ id, name, audio_cue_url }) => ({ id, name, audio_cue_url })), null, 1))

for (const c of cues) {
  const { error } = await sb.storage.from("exercise-media").upload(`cues/${c.slug}.mp3`, readFileSync(`${dir}/${c.slug}.mp3`), { contentType: "audio/mpeg", upsert: true, cacheControl: "31536000" })
  if (error) throw new Error(`${c.slug}: ${error.message}`)
}
for (const t of targets) await q("update exercises set audio_cue_url = $1 where id = $2", [publicUrl(t.slug), t.id])
console.log("wgrano", cues.length, "plików, podpięto", targets.length, "ćwiczeń")
await db.end()
