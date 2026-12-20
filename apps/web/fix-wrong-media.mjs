// Naprawa ćwiczeń pokazujących GIF innego ćwiczenia (lista z docs/audyt/AUDYT_KODU.md).
// Kopia zapasowa: docs/audyt/wrong-media-backup.json. Uruchom: node --env-file=.env.local fix-wrong-media.mjs
import { createClient } from "@supabase/supabase-js"
import fs from "fs"
const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY)

// cel ← źródło (to samo ćwiczenie z poprawnym nagraniem)
const COPY = {
  "2f126a0b": "225317c0", // PPT nauka ← PPT (leżenie)
  "be46ce46": "06af6a0c", // Wrist Flexion izometryczna ← Izometryczne zgięcie nadgarstka
  "97ff9d53": "f97638ee", // Wrist Extension izometryczna ← Izometryczne wyprostowanie nadgarstka
  "c95364c9": "d2ccd1c2", // Eccentric Wrist Flexion ← Ekscentryczne zgięcie nadgarstka
  "82266e30": "4e539492", // Tyler Twist ← Tyler Twist / Therabar
  "ce4e9dd6": "fa3a893b", // Wrist Extension Stretch ← Rozciąganie prostowników nadgarstka
  "6c166c5d": "7db651d3", // Wrist Flexion Stretch ← Rozciąganie zginaczy nadgarstka
  "ff13da93": "b0802919", // Psoas Release ← Psoas Release (pasywne rolowanie)
  "e5f33155": "3ec2c08a", // Chair Stand ← Chair Stand (sit-to-stand)
}
// bez zamiennika: usuń zły GIF; "thumb" = miniatura też jest zła
const CLEAR = {
  "c1097552": false, "28cdbce4": false, "dd37a3a5": false, "30808346": false, "2a262762": false,
  "f5fc68c1": false, "2e6a6dc8": true, "d4e4b87e": true, "cec3a5bf": false, "6a0060fa": true,
  "32bd43a5": true, "106e358f": false, "a8dfef06": true, "2f7466b0": true, "2e8df738": true,
  "61ae7646": false, "6f0175f6": false,
}
const { data: all } = await sb.from("exercises").select("id,name,animated_gif_url,thumbnail_url,video_url")
const byPrefix = (p) => { const m = all.filter((e) => e.id.startsWith(p)); if (m.length !== 1) throw new Error(`prefix ${p}: ${m.length}`); return m[0] }
const ids = [...Object.keys(COPY), ...Object.keys(CLEAR)].map((p) => byPrefix(p))
const backupPath = "../../docs/audyt/wrong-media-backup.json"
if (!fs.existsSync(backupPath)) fs.writeFileSync(backupPath, JSON.stringify(ids, null, 2))

for (const [t, s] of Object.entries(COPY)) {
  const tgt = byPrefix(t), src = byPrefix(s)
  const upd = { animated_gif_url: src.animated_gif_url, thumbnail_url: src.thumbnail_url ?? tgt.thumbnail_url, video_url: src.video_url ?? tgt.video_url }
  const { error } = await sb.from("exercises").update(upd).eq("id", tgt.id)
  console.log(error ? "ERR" : "OK ", tgt.name, "←", src.name)
}
for (const [t, thumb] of Object.entries(CLEAR)) {
  const tgt = byPrefix(t)
  const upd = thumb ? { animated_gif_url: null, thumbnail_url: null } : { animated_gif_url: null }
  const { error } = await sb.from("exercises").update(upd).eq("id", tgt.id)
  console.log(error ? "ERR" : "OK ", tgt.name, thumb ? "(GIF i miniatura usunięte)" : "(GIF usunięty)")
}
const r = await fetch("https://program.paraleczy.pl/api/revalidate-exercises", { method: "POST", headers: { "x-revalidate-secret": process.env.SUPABASE_SECRET_KEY } })
console.log("revalidate", r.status)
