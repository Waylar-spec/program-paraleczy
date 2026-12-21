// Pojedyncze nowe nagrania (folder cwiczenia/do_wgrania): film w pętli, plakat, cue, nazwa i opis w istniejącym ćwiczeniu.
//   node --env-file=.env.local media-migration/nowe-filmy.mjs <katalog z <slug>.mp4/.jpg/.mp3>
//   node --env-file=.env.local media-migration/nowe-filmy.mjs --rollback
import { readFileSync, writeFileSync, existsSync } from "node:fs"
import { fileURLToPath } from "node:url"
import { createClient } from "@supabase/supabase-js"
const FILMY = [{
  id: "ddb92b8b-05f0-430d-b709-016a904f71c5", slug: "ankle-pumps", name: "Pompowanie stopą (Ankle Pumps)", name_en: "Ankle Pumps",
  description: [
    "Leżysz na plecach albo siedzisz z wyprostowaną nogą, pięta na podłożu. Pracuje tylko stopa.",
    "1. Przyciągnij palce i całą stopę do siebie, najdalej jak się da",
    "2. Płynnie wyciągnij stopę w dół, wskazując palcami przed siebie",
    "3. Pompuj rytmicznie, bez zatrzymywania",
    "Oddech: Spokojny, równy oddech — bez wstrzymywania.",
    "Co czujesz: Praca z przodu goleni i napinająca się łydka.",
    "NAJCZĘSTSZE BŁĘDY",
    "• Ruszanie samymi palcami zamiast całą stopą",
    "• Napinanie uda i kolana",
    "• Mały zakres i za szybkie tempo",
    "Łatwiej: Mniejszy zakres, z nogą opartą wyżej na poduszce.",
    "Trudniej: Pełny zakres i sekunda zatrzymania w każdym końcu ruchu.",
    "Uwaga: Nagły ból, obrzęk, ucieplenie lub zaczerwienienie łydki, zwłaszcza po operacji — przerwij i pilnie skontaktuj się z lekarzem.",
  ].join("\n"),
}]
const backupPath = fileURLToPath(new URL("../../../docs/audyt/nowe-filmy-backup.json", import.meta.url))
const POLA = "id,name,name_en,description,animated_gif_url,video_url,thumbnail_url,audio_cue_url"
const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } })
const ok = (r) => { if (r.error) throw new Error(r.error.message); return r.data }
const backup = existsSync(backupPath) ? JSON.parse(readFileSync(backupPath, "utf8")) : []
if (process.argv[2] === "--rollback") {
  for (const { id, ...r } of backup) ok(await sb.from("exercises").update(r).eq("id", id))
  console.log("przywrócono", backup.length); process.exit(0)
}
const dir = process.argv[2]; if (!dir) throw new Error("podaj katalog z plikami")
const pub = (p) => sb.storage.from("exercise-media").getPublicUrl(p).data.publicUrl
for (const { id, slug, ...pola } of FILMY) {
  const stary = ok(await sb.from("exercises").select(POLA).eq("id", id).single())
  if (!backup.some((b) => b.id === id)) { backup.push(stary); writeFileSync(backupPath, JSON.stringify(backup, null, 1)) }
  for (const [p, f, t] of [[`loops/${slug}.mp4`, "mp4", "video/mp4"], [`posters/${slug}.jpg`, "jpg", "image/jpeg"], [`cues/${slug}.mp3`, "mp3", "audio/mpeg"]])
    ok(await sb.storage.from("exercise-media").upload(p, readFileSync(`${dir}/${slug}.${f}`), { contentType: t, upsert: true, cacheControl: "31536000" }))
  ok(await sb.from("exercises").update({ ...pola, animated_gif_url: pub(`loops/${slug}.mp4`), video_url: null, thumbnail_url: pub(`posters/${slug}.jpg`), audio_cue_url: pub(`cues/${slug}.mp3`) }).eq("id", id))
  console.log("✓", pola.name)
}
