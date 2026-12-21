// Część E przeglądu szablonów, zatwierdzona 22.12.2026: 5 s trzymania w izometrii bez czasu,
// 2 serie zamiast 3 w mobilności i ślizgach nerwów. Tylko szablony, nie trwające programy.
//   node --env-file=.env.local media-migration/szablony-serie.mjs [--apply | --rollback]
import { readFileSync, writeFileSync, existsSync } from "node:fs"
import { fileURLToPath } from "node:url"
import pg from "pg"
const backupPath = fileURLToPath(new URL("../../../docs/audyt/szablony-serie-backup.json", import.meta.url))
const db = new pg.Client({ connectionString: process.env.DATABASE_URL }); await db.connect()
const q = async (s, a) => (await db.query(s, a)).rows
const zapisz = (r) => q("update program_template_items set sets=$1, duration_seconds=$2, notes=$3 where id=$4", [r.sets, r.duration_seconds, r.notes, r.id])
if (process.argv.includes("--rollback")) {
  const b = JSON.parse(readFileSync(backupPath, "utf8")); await q("begin"); for (const r of b) await zapisz(r); await q("commit")
  console.log("przywrócono"); await db.end(); process.exit(0)
}
const IZO = /^(Quad Set|Aktywacja TrA|Napięcia pośladków|Izometryczne skłony boczne|Short Foot|McGill|Korekta ustawienia stopy|Pseudo-łuk)/
const MOB = /^(Cat-Cow|Krążenia kostki|Mobilizacja piersiowa|Open book|Radial Nerve|Rotacje biodra|Rotacje kolan|SLR Neuro|Slump|Tendon Gliding|ULNT|Wahadło|Wall Angels|Wall Slides|Windmill|Ślizgi łokciem)|Nerve (Slider|Tensioner)/
const items = await q(`select i.id, i.sets, i.reps, i.duration_seconds, i.notes, e.name en, t.name tn from program_template_items i join exercises e on e.id=i.exercise_id join program_templates t on t.id=i.template_id
  where (t.is_public or t.practitioner_id is not null) and i.reps is not null and i.duration_seconds is null order by e.name, t.name`)
const izo = items.filter((i) => IZO.test(i.en)), mob = items.filter((i) => MOB.test(i.en) && i.sets === 3)
for (const i of izo) console.log("5 s |", i.en.slice(0, 40), "|", i.tn.slice(0, 45), `| ${i.sets}×${i.reps} |`, (i.notes ?? "").slice(0, 140))
for (const i of mob) console.log("2 s. |", i.en.slice(0, 40), "|", i.tn.slice(0, 45), `| ${i.sets}×${i.reps} |`, /seri|3\s*[x×]/i.test(i.notes ?? "") ? "!!! " + i.notes : "")
console.log("izometria", izo.length, "| mobilność", mob.length)
if (process.argv.includes("--apply")) {
  if (existsSync(backupPath)) throw new Error("kopia już istnieje")
  writeFileSync(backupPath, JSON.stringify([...izo, ...mob].map(({ id, sets, duration_seconds, notes }) => ({ id, sets, duration_seconds, notes })), null, 1))
  await q("begin"); for (const i of izo) await zapisz({ ...i, duration_seconds: 5 }); for (const i of mob) await zapisz({ ...i, sets: 2, notes: i.notes?.replace("3 × 10 w każdą", "2 × 10 w każdą") ?? null }); await q("commit"); console.log("✓ zapisano")
}
await db.end()
