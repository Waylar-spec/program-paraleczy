// Uzupełnienie 6 faz z 3–4 ćwiczeniami do min. 5, w miarę możliwości Twoimi nagraniami (2026-12-21).
// Dopisuje pozycje na końcu szablonu fazy (nowe przypisania). Uruchamiaj z apps/web:
//   node --env-file=.env.local protokoly-uzupelnienie.mjs [--apply | --rollback]
import fs from "fs"
import { createClient } from "@supabase/supabase-js"

const BACKUP = "../../docs/audyt/protokoly-uzupelnienie-backup.json"
const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } })
const mode = process.argv.includes("--apply") ? "apply" : process.argv.includes("--rollback") ? "rollback" : "dry"
const ok = (r, w) => { if (r.error) throw new Error(`${w}: ${r.error.message}`); return r }

if (mode === "rollback") {
  const { insertedIds } = JSON.parse(fs.readFileSync(BACKUP, "utf8"))
  ok(await sb.from("program_template_items").delete().in("id", insertedIds), "usuwanie")
  console.log("↩︎ usunięto", insertedIds.length, "pozycji"); process.exit(0)
}

const D = (sets, reps, notes = null) => ({ sets, reps, duration_seconds: null, notes })
const T = (sets, s, notes = null) => ({ sets, reps: null, duration_seconds: s, notes })
const PLAN = [
  ["Tendinopatia Pośladkowa (GTPS)", 1, [
    ["Leg levelers — wyrównywanie bioder", D(3, 10, "Stoisz na stopniu bolesną nogą, druga swobodnie. Unoś i opuszczaj miednicę po stronie wolnej nogi. Bez przechylania tułowia.")],
    ["Mini Squat (ostrożnie — zakres do granicy bólu)", D(3, 12, "Kolana nad stopami, bez wypychania biodra w bok.")],
  ]],
  ["Koślawe Kolana — Dorosły (Genu Valgum)", 1, [
    ["Single leg Balance", T(3, 30, "Kolano nad środkiem stopy, łuk stopy aktywny. Lustro pomaga.")],
    ["Przysiad z asekuracją gumy", D(3, 10, "Guma nad kolanami ciągnie je do środka — Ty utrzymujesz kolana nad stopami.")],
  ]],
  ["Tendinopatia Rzepki (Kolano Skoczka)", 1, [
    ["Quad Set (izometria czworogłowego)", D(3, 10, "Każde napięcie przytrzymaj 5 s. Bez bólu pod rzepką.")],
  ]],
  ["Tendinopatia Achillesa", 3, [
    ["Przysiad przedni", D(3, 12, "Utrzymanie siły całej nogi. Progresja: plecak z obciążeniem.")],
    ["Single leg Balance", T(3, 30, "Progresja: oczy zamknięte albo miękkie podłoże.")],
  ]],
  ["Tendinopatia de Quervain (Kciuk Matki)", 1, [
    ["Tendon Gliding (ślizgi ścięgien)", D(2, 10, "Spokojnie, bez bólu po stronie kciuka.")],
    ["Kręgi nadgarstka (Wrist Circles)", D(2, 10, "Mały zakres, bez bólu.")],
  ]],
  ["Tendinopatia de Quervain (Kciuk Matki)", 3, [
    ["Tendon Gliding (ślizgi ścięgien)", D(2, 10)],
    ["Spacer farmera (Farmer's Carry)", D(3, 10, "Neutralny nadgarstek, chwyt pełną dłonią. Progresja: cięższe torby.")],
  ]],
]

const { data: protos } = ok(await sb.from("rehabilitation_protocols").select("id,name"), "protokoły")
const { data: phases } = ok(await sb.from("protocol_phases").select("protocol_id,order,template_id"), "fazy")
const rows = []
for (const [pn, f, adds] of PLAN) {
  const p = protos.find(p => p.name === pn); if (!p) throw new Error(pn)
  const t = phases.find(x => x.protocol_id === p.id && x.order === f).template_id
  const { data: cur } = ok(await sb.from("program_template_items").select("order,exercise_id").eq("template_id", t), "pozycje")
  let next = Math.max(0, ...cur.map(c => c.order)) + 1
  for (const [name, set] of adds) {
    const { data: e } = ok(await sb.from("exercises").select("id").eq("name", name), name)
    if (e.length !== 1) throw new Error(`${name}: ${e.length}`)
    if (cur.some(c => c.exercise_id === e[0].id)) throw new Error(`${pn} F${f}: ${name} już jest`)
    rows.push({ template_id: t, exercise_id: e[0].id, order: next++, rest_seconds: 30, ...set })
    console.log(`${pn} F${f}: + ${name}`)
  }
}
if (mode === "dry") process.exit(0)
if (fs.existsSync(BACKUP)) throw new Error("kopia już istnieje")
const { data: ins } = ok(await sb.from("program_template_items").insert(rows).select("id"), "dodawanie")
fs.writeFileSync(BACKUP, JSON.stringify({ insertedIds: ins.map(i => i.id) }, null, 1))
console.log(`✓ dodano ${ins.length}, kopia: ${BACKUP}`)
