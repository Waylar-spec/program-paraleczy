// Izometria, przy której notatka fizjoterapeuty podaje czas trzymania („Trzymaj 5 s”), a dawka go nie miała.
// Do tego teksty faz zgodne ze zmianami z szablony-dobor.mjs (Achilles F3 3×/tydz., de Quervain F1 bez Finkelsteina).
//   node --env-file=.env.local media-migration/szablony-czasy-z-notatek.mjs [--apply | --rollback]
import { readFileSync, writeFileSync, existsSync } from "node:fs"
import { fileURLToPath } from "node:url"
import pg from "pg"
const backupPath = fileURLToPath(new URL("../../../docs/audyt/szablony-czasy-backup.json", import.meta.url))
const db = new pg.Client({ connectionString: process.env.DATABASE_URL }); await db.connect()
const q = async (s, a) => (await db.query(s, a)).rows
const setItem = (r) => q("update program_template_items set sets=$1, reps=$2, duration_seconds=$3 where id=$4", [r.sets, r.reps, r.duration_seconds, r.id])
const setFaza = (f) => q("update protocol_phases set patient_intro=$1, rules=$2 where id=$3", [f.patient_intro, f.rules, f.id])
if (process.argv.includes("--rollback")) {
  const b = JSON.parse(readFileSync(backupPath, "utf8")); await q("begin"); for (const r of b.items) await setItem(r); for (const f of b.fazy) await setFaza(f); await q("commit")
  console.log("przywrócono"); await db.end(); process.exit(0)
}
const items = await q(`select i.id, i.sets, i.reps, i.duration_seconds, i.notes, e.name en, t.name tn from program_template_items i join exercises e on e.id=i.exercise_id join program_templates t on t.id=i.template_id
  where i.reps is not null and i.duration_seconds is null and (t.is_public or t.practitioner_id is not null) and e.name ~ '^(Quad Set|Aktywacja TrA|Napięcia pośl|Craniocerv|Izometryczny wyprost kolana|Short Foot|McGill)'`)
const plan = items.flatMap((i) => {
  const n = i.notes ?? ""
  if (i.en.startsWith("Craniocerv")) return /10 × 10 sekund/.test(n) ? [{ ...i, z: { sets: 1, reps: 10, duration_seconds: 10 } }] : []
  if (i.en.startsWith("McGill")) return /trzymaj 8–10 s/.test(n) ? [{ ...i, z: { sets: 3, reps: 6, duration_seconds: 8 } }] : []
  const m = n.match(/(?:trzymaj|napięcie|brzucha,)\s*(\d+)\s?s/i)
  return m ? [{ ...i, z: { sets: i.sets, reps: i.reps, duration_seconds: Number(m[1]) } }] : []
})
for (const p of plan) console.log(`${p.tn.slice(0, 50)} | ${p.en.slice(0, 30)} | ${p.sets}×${p.reps} → ${p.z.sets}×${p.z.reps}×${p.z.duration_seconds}s | ${p.notes.slice(0, 60)}`)
const fazy = await q(`select f.id, f.patient_intro, f.rules, f.template_id from protocol_phases f where f.template_id in ('7281d054-d9ce-4bea-b649-8908ea57d9a9','09fd4682-6681-4059-af22-d60a21293cae')`)
const nowe = fazy.map((f) => f.template_id.startsWith("7281") ? { ...f, patient_intro: f.patient_intro.replace("2× w tygodniu", "3× w tygodniu"), rules: f.rules.replace("2 sesje w tygodniu", "3 sesje w tygodniu") }
  : { ...f, rules: f.rules.replace(/• Jeśli Finkelstein Stretch[^\n]*/, "• Rozciąganie ścięgien kciuka wprowadzimy dopiero w fazie 2, gdy ból wyraźnie spadnie") })
if (nowe.length !== 2 || nowe.some((n, i) => n.rules === fazy[i].rules)) throw new Error("teksty faz nie pasują")
console.log("pozycji", plan.length, "| fazy", nowe.length)
if (process.argv.includes("--apply")) {
  if (existsSync(backupPath)) throw new Error("kopia już istnieje")
  writeFileSync(backupPath, JSON.stringify({ items: plan.map(({ id, sets, reps, duration_seconds }) => ({ id, sets, reps, duration_seconds })), fazy: fazy.map(({ id, patient_intro, rules }) => ({ id, patient_intro, rules })) }, null, 1))
  await q("begin"); for (const p of plan) await setItem({ id: p.id, ...p.z }); for (const f of nowe) await setFaza(f); await q("commit"); console.log("✓ zapisano")
}
await db.end()
