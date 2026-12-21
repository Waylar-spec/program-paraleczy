// Poprawki po scaleniu duplikatów (zasada: najpierw własne nagrania, potem Physitrack).
//  - „Rotational Angular Breathing (RAB)” przejmuje całą treść usuniętego własnego „Oddech rotacyjny Schroth”
//    (nazwa, opis, zdjęcie, ustawienia) — id zostaje, więc szablony i programy pacjentów dalej działają.
//  - „Hamstring Curl w leżeniu” i „Elbow Flexion/Extension ROM” dostają animację po usuniętym duplikacie
//    (tylko w polach, które były puste).
// Uruchamiaj z apps/web:
//   node --env-file=.env.local popraw-po-scaleniu.mjs [--apply | --rollback]
import fs from "fs"
import { createClient } from "@supabase/supabase-js"

const BACKUP = "../../docs/audyt/duplikaty-poprawki-backup.json"
const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } })
const mode = process.argv.includes("--apply") ? "apply" : process.argv.includes("--rollback") ? "rollback" : "dry"
const ok = (r, w) => { if (r.error) throw new Error(`${w}: ${r.error.message}`); return r }

if (mode === "rollback") {
  for (const row of JSON.parse(fs.readFileSync(BACKUP, "utf8"))) {
    const { id, created_at, ...rest } = row
    ok(await sb.from("exercises").update(rest).eq("id", id), row.name)
  }
  console.log("↩︎ przywrócono")
  process.exit(0)
}

const merged = JSON.parse(fs.readFileSync("../../docs/audyt/duplikaty-backup.json", "utf8"))
const deleted = name => merged.flatMap(g => g.dups).find(d => d.row.name === name)?.row
const MEDIA = ["animated_gif_url", "thumbnail_url", "video_url", "audio_cue_url"]

const fixes = [] // { keeperName, set }
{ // RAB ← własne „Oddech rotacyjny Schroth”
  const own = deleted("Oddech rotacyjny Schroth (Rotational Breathing)")
  const { id, created_at, ...content } = own
  fixes.push({ keeperName: "Rotational Angular Breathing (RAB)", set: content })
}
for (const [keeperName, dupName] of [
  ["Hamstring Curl w leżeniu (bierne zginanie)", "Hamstring Curl (leżenie — bierne zginanie)"],
  ["Elbow Flexion/Extension ROM", "Elbow Flexion/Extension (bez obciążenia — ROM)"],
]) fixes.push({ keeperName, fromDup: deleted(dupName) })

const before = []
for (const f of fixes) {
  const { data } = ok(await sb.from("exercises").select("*").eq("name", f.keeperName), f.keeperName)
  if (data.length !== 1) throw new Error(`${f.keeperName}: ${data.length} wierszy`)
  const k = data[0]
  before.push(k)
  if (f.fromDup) f.set = Object.fromEntries(MEDIA.filter(m => !k[m] && f.fromDup[m]).map(m => [m, f.fromDup[m]]))
  f.id = k.id
  console.log(`${f.keeperName}: ${Object.keys(f.set).join(", ")}`)
}
if (mode === "dry") process.exit(0)
if (fs.existsSync(BACKUP)) throw new Error("kopia już istnieje — poprawki były zastosowane")
fs.writeFileSync(BACKUP, JSON.stringify(before, null, 1))
for (const f of fixes) ok(await sb.from("exercises").update(f.set).eq("id", f.id), f.keeperName)
console.log("✓ zastosowano, kopia:", BACKUP)
