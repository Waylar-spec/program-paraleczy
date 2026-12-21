// Protokoły: ćwiczenia z Physitracka → Twoje odpowiedniki (2026-12-21).
//  Spacer (PT) i Ćwiczenia aerobowe (bez nagrania) → Spacer/Aktywność aerobowa (własne)
//  Stanie na jednej nodze (równoważnia) (PT) → Single leg Balance (własne)
// Gdy faza ma już docelowe ćwiczenie, zbędna pozycja jest usuwana (zostaje dłuższy czas).
// Opis „Spacer/Aktywność aerobowa” przestaje mówić tylko o bólu krzyża.
// Uruchamiaj z apps/web:  node --env-file=.env.local protokoly-wlasne.mjs [--apply | --rollback]
import fs from "fs"
import { createClient } from "@supabase/supabase-js"

const BACKUP = "../../docs/audyt/protokoly-wlasne-backup.json"
const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } })
const mode = process.argv.includes("--apply") ? "apply" : process.argv.includes("--rollback") ? "rollback" : "dry"
const ok = (r, w) => { if (r.error) throw new Error(`${w}: ${r.error.message}`); return r }

if (mode === "rollback") {
  const b = JSON.parse(fs.readFileSync(BACKUP, "utf8"))
  for (const it of b.updated) { const { id, ...rest } = it; ok(await sb.from("program_template_items").update(rest).eq("id", id), "przywróć") }
  if (b.deleted.length) ok(await sb.from("program_template_items").insert(b.deleted), "odtwórz")
  ok(await sb.from("exercises").update({ description: b.description.text }).eq("id", b.description.id), "opis")
  console.log("↩︎ przywrócono"); process.exit(0)
}

const exId = async n => { const { data } = ok(await sb.from("exercises").select("id,description").eq("name", n), n); if (data.length !== 1) throw new Error(n); return data[0] }
const { data: ph } = ok(await sb.from("protocol_phases").select("template_id"), "fazy")
const protoTpls = new Set(ph.map(p => p.template_id))
const PAIRS = [["Spacer", "Spacer/Aktywność aerobowa"], ["Ćwiczenia aerobowe", "Spacer/Aktywność aerobowa"], ["Stanie na jednej nodze (równoważnia)", "Single leg Balance"]]

const updated = [], deleted = [], ops = []
const taken = new Map() // template → Set(exercise_id) po zmianach
for (const [from, to] of PAIRS) {
  const a = await exId(from), b = await exId(to)
  const { data: items } = ok(await sb.from("program_template_items").select("*").eq("exercise_id", a.id), from)
  for (const it of items.filter(i => protoTpls.has(i.template_id))) {
    if (!taken.has(it.template_id)) { const { data } = ok(await sb.from("program_template_items").select("id,exercise_id,duration_seconds").eq("template_id", it.template_id), "t"); taken.set(it.template_id, data) }
    const cur = taken.get(it.template_id); const existing = cur.find(c => c.exercise_id === b.id)
    if (existing) {
      deleted.push(it)
      if ((it.duration_seconds ?? 0) > (existing.duration_seconds ?? 0)) { updated.push({ id: existing.id, duration_seconds: existing.duration_seconds }); ops.push(["upd", existing.id, { duration_seconds: it.duration_seconds }]) }
      ops.push(["del", it.id]); console.log(`usuń  ${from} (cel już w fazie)  [${it.template_id.slice(0, 8)}]`)
    } else {
      updated.push({ id: it.id, exercise_id: it.exercise_id }); ops.push(["upd", it.id, { exercise_id: b.id }])
      cur.push({ id: it.id, exercise_id: b.id, duration_seconds: it.duration_seconds }); console.log(`zamień ${from} → ${to}  [${it.template_id.slice(0, 8)}]`)
    }
  }
}
const spacer = await exId("Spacer/Aktywność aerobowa")
const newDesc = [
  "Jedno z najbardziej niedocenianych „ćwiczeń” — regularny ruch zmniejsza ból, poprawia kondycję stawów i serca oraz zmniejsza ryzyko nawrotów.",
  "",
  "Marsz w tempie, w którym możesz mówić, ale nie śpiewać",
  "Pływanie, rower, nordic walking — wszystko działa",
  "Czas jak w Twoim programie; cel docelowy: 150 min aktywności tygodniowo",
  "Ból max 3/10 w trakcie i następnego dnia nie gorzej",
  "Częstotliwość: codziennie",
].join("\n")
console.log(`\nzmian: ${ops.length}`)
if (mode === "dry") process.exit(0)
if (fs.existsSync(BACKUP)) throw new Error("kopia już istnieje")
fs.writeFileSync(BACKUP, JSON.stringify({ updated, deleted, description: { id: spacer.id, text: spacer.description } }, null, 1))
for (const [op, id, set] of ops) ok(op === "del" ? await sb.from("program_template_items").delete().eq("id", id) : await sb.from("program_template_items").update(set).eq("id", id), op)
ok(await sb.from("exercises").update({ description: newDesc }).eq("id", spacer.id), "opis")
console.log("✓ zastosowano, kopia:", BACKUP)
