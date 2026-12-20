// Własne nagrania zamiast Physitrack/Vimeo + scalenie Squatów w "Przysiad przedni".
//   node --env-file=.env.local media-migration/filmy-apply.mjs <gotowe-dir> <mp3-dir>   wgraj i podmień
//   node --env-file=.env.local media-migration/filmy-apply.mjs --rollback               przywróć stan sprzed
// <gotowe-dir> zawiera loops/<video>.mp4 i posters/<video>.jpg; <mp3-dir> zawiera <cue>.mp3 dla wpisów z "text".
import { readFileSync, writeFileSync, existsSync } from "node:fs"
import { fileURLToPath } from "node:url"
import { createClient } from "@supabase/supabase-js"
import pg from "pg"

const here = fileURLToPath(new URL(".", import.meta.url))
const backupPath = here + "../../../docs/audyt/filmy-backup.json"
const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY)
const db = new pg.Client({ connectionString: process.env.DATABASE_URL }); await db.connect()
const q = async (s, a) => (await db.query(s, a)).rows
const pub = (path) => `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/exercise-media/${path}`

const SQUATS = ["c605426c", "822bfdcd"] // Squat (pełny), Squat (przysiad) -> Przysiad przedni
const FRONT_SQUAT = "71e1b201"

if (process.argv[2] === "--rollback") {
  const b = JSON.parse(readFileSync(backupPath, "utf8"))
  await q("begin")
  for (const e of b.squatExercises) await q("insert into exercises select * from json_populate_record(null::exercises, $1) on conflict (id) do nothing", [JSON.stringify(e)])
  for (const r of b.templateItems) await q("update program_template_items set exercise_id = $1 where id = $2", [r.exercise_id, r.id])
  for (const r of b.patientItems) await q("update patient_program_items set exercise_id = $1 where id = $2", [r.exercise_id, r.id])
  for (const r of b.media) await q("update exercises set animated_gif_url=$1, video_url=$2, thumbnail_url=$3, audio_cue_url=$4 where id=$5", [r.animated_gif_url, r.video_url, r.thumbnail_url, r.audio_cue_url, r.id])
  await q("commit")
  console.log("przywrócono: media", b.media.length, "| squaty", b.squatExercises.length, "| pozycje", b.templateItems.length + b.patientItems.length)
  await db.end(); process.exit(0)
}

const [gotowe, mp3dir] = process.argv.slice(2)
if (!gotowe || !mp3dir) throw new Error("użycie: filmy-apply.mjs <gotowe-dir> <mp3-dir>")
const plan = JSON.parse(readFileSync(here + "filmy-pl.json", "utf8"))
const all = await q("select id::text, name, animated_gif_url, video_url, thumbnail_url, audio_cue_url from exercises")
const one = (p) => { const m = all.filter((r) => r.id.startsWith(p)); if (m.length !== 1) throw new Error(`prefix ${p}: ${m.length}`); return m[0] }
const front = one(FRONT_SQUAT).id
const squatIds = SQUATS.map((p) => one(p).id)

// 1) kopia zapasowa (tylko za pierwszym razem — kolejne uruchomienia nie nadpisują oryginału)
if (!existsSync(backupPath)) {
  writeFileSync(backupPath, JSON.stringify({
    media: plan.flatMap((p) => p.ids.map(one)),
    squatExercises: await q("select * from exercises where id = any($1)", [squatIds]),
    templateItems: await q("select id, template_id, exercise_id from program_template_items where exercise_id = any($1)", [squatIds]),
    patientItems: await q("select id, program_id, exercise_id from patient_program_items where exercise_id = any($1)", [squatIds]),
  }, null, 1))
}

// 2) pliki do Supabase Storage
const up = async (path, file, contentType) => {
  const { error } = await sb.storage.from("exercise-media").upload(path, readFileSync(file), { contentType, upsert: true, cacheControl: "31536000" })
  if (error) throw new Error(`${path}: ${error.message}`)
}
for (const v of new Set(plan.map((p) => p.video))) {
  await up(`loops/${v}.mp4`, `${gotowe}/loops/${v}.mp4`, "video/mp4")
  await up(`posters/${v}.jpg`, `${gotowe}/posters/${v}.jpg`, "image/jpeg")
}
for (const p of plan.filter((p) => p.text)) await up(`cues/${p.cue}.mp3`, `${mp3dir}/${p.cue}.mp3`, "audio/mpeg")

// 3) baza: media + scalenie squatów
await q("begin")
let n = 0
for (const p of plan) for (const pre of p.ids) {
  const e = one(pre)
  await q("update exercises set animated_gif_url=$1, video_url=null, thumbnail_url=$2, audio_cue_url=coalesce($3, audio_cue_url) where id=$4",
    [pub(`loops/${p.video}.mp4`), pub(`posters/${p.video}.jpg`), p.cue ? pub(`cues/${p.cue}.mp3`) : null, e.id])
  n++
}
const t = await q("update program_template_items set exercise_id=$1 where exercise_id = any($2) returning id", [front, squatIds])
const pi = await q("update patient_program_items set exercise_id=$1 where exercise_id = any($2) returning id", [front, squatIds])
await q("update patient_exercise_feedback set exercise_id=$1 where exercise_id = any($2)", [front, squatIds])
await q("delete from exercises where id = any($1)", [squatIds])
await q("commit")
console.log("ćwiczenia z nowym filmem:", n, "| squat -> przysiad przedni: szablony", t.length, "programy pacjentów", pi.length, "| usunięto", squatIds.length)
await db.end()
