// Własne nagrania zamiast Physitracka — poprawki ręczne (2026-12-21):
//  A. „Odwodzenie biodra w leżeniu bokiem” przejmuje własną wersję (Vimeo) usuniętego „Side lying hip abduction”;
//     nazwa po polsku, angielska w name_en, żeby dało się wyszukać.
//  B. „Side Plank asymetryczny (Schroth)” dostaje nagranie własnego „Side Plank” i opis pod skoliozę.
//  C. Do szablonu „Kręgosłup szyjny — ćwiczenia ogólne” dochodzi „Lean away scoops” zaraz po rozciąganiu dźwigacza.
// (Scalenie trapezu/levatora do „Rozciąganie dźwigacza łopatki” robi scal-duplikaty.mjs --plan duplikaty-plan-3.json.)
// Uruchamiaj z apps/web:  node --env-file=.env.local wlasne-nagrania.mjs [--apply | --rollback]
import fs from "fs"
import { createClient } from "@supabase/supabase-js"

const BACKUP = "../../docs/audyt/wlasne-nagrania-backup.json"
const TEMPLATE = "8a079cea-5379-4391-9dbb-86a269592df1"
const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } })
const mode = process.argv.includes("--apply") ? "apply" : process.argv.includes("--rollback") ? "rollback" : "dry"
const ok = (r, w) => { if (r.error) throw new Error(`${w}: ${r.error.message}`); return r }
const one = async name => { const { data } = ok(await sb.from("exercises").select("*").eq("name", name), name); if (data.length !== 1) throw new Error(`${name}: ${data.length}`); return data[0] }

if (mode === "rollback") {
  const b = JSON.parse(fs.readFileSync(BACKUP, "utf8"))
  for (const row of b.exercises) { const { id, created_at, ...rest } = row; ok(await sb.from("exercises").update(rest).eq("id", id), row.name) }
  ok(await sb.from("program_template_items").delete().eq("id", b.insertedItemId), "usunięcie Lean away scoops")
  for (const it of b.shiftedItems) ok(await sb.from("program_template_items").update({ order: it.order }).eq("id", it.id), "kolejność")
  console.log("↩︎ przywrócono"); process.exit(0)
}

const merged = JSON.parse(fs.readFileSync("../../docs/audyt/duplikaty-backup.json", "utf8"))
const ownHip = merged.flatMap(g => g.dups).find(d => d.row.name === "Side lying hip abduction").row
const hip = await one("Odwodzenie biodra w leżeniu bokiem")
const sidePlank = await one("Side Plank")
const asym = await one("Side Plank asymetryczny (Schroth)")
const levator = await one("Rozciąganie dźwigacza łopatki")
const scoops = await one("Lean away scoops")

const { id: _i, created_at: _c, body_part: _b, category: _k, difficulty: _d, ...hipContent } = ownHip
const setHip = { ...hipContent, name: "Odwodzenie biodra w leżeniu bokiem", name_en: "Side Lying Hip Abduction" }

const setAsym = {
  animated_gif_url: sidePlank.animated_gif_url,
  thumbnail_url: sidePlank.thumbnail_url,
  video_url: sidePlank.video_url,
  name_en: "Asymmetric Side Plank (Schroth)",
  description: [
    "Deska boczna asymetryczna wg Schrotha — ta sama pozycja co zwykły Side Plank, ale strony nie są równe: dłużej trzymasz po stronie wklęsłej krzywizny, krócej po wypukłej. Wzmacnia osłabione mięśnie boczne tułowia po stronie wklęsłej. Którą stronę traktować jako wklęsłą, ustala fizjoterapeuta.",
    "Leżysz na boku, stopy ustawione jedna przed drugą. Łokieć dokładnie pod barkiem. Ustaw łopatkę przed startem.",
    "1. Zacznij od strony wklęsłej",
    "2. Wypchnij biodra w górę i wyprostuj skręt miednicy",
    "3. Utrzymaj ok. 20 s",
    "4. Przejdź na stronę wypukłą i utrzymaj o połowę krócej, ok. 10 s",
    "Oddech: Spokojnie, bez wstrzymywania.",
    "Co czujesz: Mocniej pracuje bok po stronie wklęsłej.",
    "NAJCZĘSTSZE BŁĘDY",
    "• Równy czas na obie strony — cała idea to asymetria",
    "• Zapadnięcie dolnego barku",
    "• Biodra opadające w dół",
    "Łatwiej: Na kolanach zamiast na stopach, z zachowaniem proporcji czasu.",
    "Uwaga: Ból w barku podporowym — sprawdź, czy łokieć jest dokładnie pod barkiem.",
  ].join("\n"),
}

const { data: items } = ok(await sb.from("program_template_items").select("id,order,exercise_id").eq("template_id", TEMPLATE).order("order"), "szablon")
if (items.some(i => i.exercise_id === scoops.id)) throw new Error("Lean away scoops już jest w szablonie")
const anchor = items.find(i => i.exercise_id === levator.id) ?? items.find(i => i.order === 6)
const insertOrder = anchor.order + 1
const shifted = items.filter(i => i.order >= insertOrder)

console.log("A:", Object.keys(setHip).join(", "))
console.log("B:", Object.keys(setAsym).join(", "))
console.log(`C: Lean away scoops na pozycji ${insertOrder}, przesunięte: ${shifted.length}`)
if (mode === "dry") process.exit(0)
if (fs.existsSync(BACKUP)) throw new Error("kopia już istnieje")

const backup = { exercises: [hip, asym], shiftedItems: shifted.map(i => ({ id: i.id, order: i.order })), insertedItemId: null }
fs.writeFileSync(BACKUP, JSON.stringify(backup, null, 1))
ok(await sb.from("exercises").update(setHip).eq("id", hip.id), "A")
ok(await sb.from("exercises").update(setAsym).eq("id", asym.id), "B")
for (const it of [...shifted].reverse()) ok(await sb.from("program_template_items").update({ order: it.order + 1 }).eq("id", it.id), "kolejność")
const ins = ok(await sb.from("program_template_items").insert({ template_id: TEMPLATE, exercise_id: scoops.id, order: insertOrder, sets: scoops.default_sets, reps: scoops.default_reps, duration_seconds: scoops.default_duration_seconds, rest_seconds: 30 }).select("id").single(), "C")
backup.insertedItemId = ins.data.id
fs.writeFileSync(BACKUP, JSON.stringify(backup, null, 1))
console.log("✓ zastosowano, kopia:", BACKUP)
