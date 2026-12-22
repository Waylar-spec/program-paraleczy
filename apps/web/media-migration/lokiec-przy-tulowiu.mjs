// Po operacji barku nie wolno czynnie unosić ręki, a nowe nagranie „Zginanie i prostowanie łokcia” pokazuje rękę
// uniesioną przed siebie. Szablony „Artroskopia barku” dostają więc osobną wersję z ramieniem przy tułowiu
// (dotychczasowy cue lokiec-zakres.mp3, na razie bez filmu).
//   node --env-file=.env.local media-migration/lokiec-przy-tulowiu.mjs [--apply | --rollback]
import { readFileSync, writeFileSync } from "node:fs"
import { fileURLToPath } from "node:url"
import { createClient } from "@supabase/supabase-js"
const STARE = "d4e4b87e-a1f2-4f8e-acce-eb094d765e48"
const NAZWA = "Zginanie i prostowanie łokcia — ramię przy tułowiu"
const backupPath = fileURLToPath(new URL("../../../docs/audyt/lokiec-przy-tulowiu-backup.json", import.meta.url))
const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } })
const ok = (r) => { if (r.error) throw new Error(r.error.message); return r.data }
if (process.argv.includes("--rollback")) {
  const b = JSON.parse(readFileSync(backupPath, "utf8"))
  for (const id of b.items) ok(await sb.from("program_template_items").update({ exercise_id: STARE }).eq("id", id))
  ok(await sb.from("exercises").delete().eq("id", b.nowe))
  console.log("przywrócono", b.items.length); process.exit(0)
}
const items = ok(await sb.from("program_template_items").select("id,program_templates!inner(name)").eq("exercise_id", STARE).ilike("program_templates.name", "Artroskopia barku%"))
for (const i of items) console.log(" ", i.program_templates.name)
if (items.length !== 4) throw new Error("oczekiwane 4 pozycje, jest " + items.length)
if (ok(await sb.from("exercises").select("id").eq("name", NAZWA)).length) throw new Error("ćwiczenie już istnieje")
if (!process.argv.includes("--apply")) { console.log("próba, bez zapisu"); process.exit(0) }
const { id: _id, created_at: _c, ...wzor } = ok(await sb.from("exercises").select("*").eq("id", STARE).single())
const nowe = ok(await sb.from("exercises").insert({
  ...wzor, name: NAZWA, name_en: "Elbow Flexion/Extension (Arm at Side)",
  animated_gif_url: null, video_url: null, thumbnail_url: null,
  audio_cue_url: sb.storage.from("exercise-media").getPublicUrl("cues/lokiec-zakres.mp3").data.publicUrl,
  description: [
    "Stoisz albo siedzisz, ramię luźno przy tułowiu. Porusza się tylko łokieć.",
    "1. Powoli zegnij łokieć i przybliż dłoń do barku tak daleko, jak możesz bez bólu",
    "2. Spokojnie wyprostuj rękę do końca",
    "Oddech: Spokojny, równy oddech — bez wstrzymywania.",
    "NAJCZĘSTSZE BŁĘDY",
    "• Odrywanie ramienia od tułowia",
    "• Unoszenie barku do ucha",
    "• Szarpanie i dociskanie na siłę",
    "Uwaga: Po operacji barku nie unoś ręki przed siebie ani w bok, dopóki nie pozwoli na to fizjoterapeuta.",
  ].join("\n"),
}).select("id").single()).id
writeFileSync(backupPath, JSON.stringify({ nowe, items: items.map((i) => i.id) }, null, 1))
for (const i of items) ok(await sb.from("program_template_items").update({ exercise_id: nowe }).eq("id", i.id))
console.log("✓ nowe ćwiczenie i", items.length, "pozycje szablonów")
