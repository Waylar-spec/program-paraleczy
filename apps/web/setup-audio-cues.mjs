// Adds exercises.audio_cue_url and links Fizjofy voice cues to the exercises
// that are clearly the same movement. Safe to re-run.
//   node --env-file=.env.local setup-audio-cues.mjs
import pg from "pg"

const CDN = "https://cdn.fizjofy.pl/cues"

// exercise name in this app -> Fizjofy slug. Only exact matches: variants
// (bird-dog "w zgięciu", plank, wall-sit z gumą, child pose na QL) stay out.
const MAP = {
  "Mostek (Glute Bridge)": "glute-bridge",
  "Dead Bug": "deadbug",
  "Dead Bug (nacisk na PPT)": "deadbug",
  "Dead Bug z naciskiem na PPT": "deadbug",
  "RDL (Romanian Deadlift)": "rdl",
  "Piriformis stretch": "piriformis-stretch",
  "Side Plank": "side-plank",
  "Side Plank na kolanach": "assisted-side-plank",
  "Superman (leżenie na brzuchu — unoszenie)": "superman",
  "Overhead Press": "overhead-press",
  "Wiosłowanie z gumą (Rowing)": "resisted-row",
  "Wykrok boczny": "lateral-lunge",
  "Hip Flexor Stretch (wykrok klęczny)": "kneeling-hip-flexor-stretch",
  "Rozciąganie zginaczy biodra (Hip Flexor Stretch)": "kneeling-hip-flexor-stretch",
  "Rozciąganie prostowników nadgarstka": "wrist-extensor-stretch",
  "Wrist Extension Stretch (rozciąganie prostowników)": "wrist-extensor-stretch",
  "Rozciąganie czworogłowego uda": "quad-stretch",
  "Hollow Body Hold": "hollow-hold",
  "Calf Raise dwunożny": "calf-raise-and-lowering",
  "Calf Raise": "calf-raise-and-lowering",
}

const c = new pg.Client({ connectionString: process.env.DATABASE_URL })
await c.connect()
await c.query(`alter table exercises add column if not exists audio_cue_url text`)

let linked = 0
for (const [name, slug] of Object.entries(MAP)) {
  const r = await c.query(
    `update exercises set audio_cue_url = $1 where name = $2 and audio_cue_url is null`,
    [`${CDN}/${slug}.mp3`, name]
  )
  if (r.rowCount === 0) console.log("  pominięte (brak lub już ustawione):", name)
  linked += r.rowCount
}
console.log(`Kolumna gotowa, podpięto cue do ${linked} ćwiczeń.`)
await c.end()
