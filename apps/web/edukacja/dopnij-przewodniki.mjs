// 1) Dopina przewodnik protokołu do aktywnych programów pacjentów, które go nie mają.
// 2) Usuwa z opisów faz dwa procenty bez źródła (Achilles F2, skręcenie kostki F2).
//   node --env-file=.env.local edukacja/dopnij-przewodniki.mjs [--rollback]
// Kopia: docs/audyt/dopnij-przewodniki-backup.json
import { readFileSync, writeFileSync, existsSync } from "node:fs"
import { fileURLToPath } from "node:url"
import pg from "pg"
const backupPath = fileURLToPath(new URL("../../../docs/audyt/dopnij-przewodniki-backup.json", import.meta.url))
const ZDANIA = [
  ["Tendinopatia Achillesa%", " — 77% biegaczy wróciło do sportu po 12 tygodniach tej terapii.", ". Efekty budują się przez tygodnie regularnej pracy."],
  ["Niestabilność Stawu Skokowego%", "Badania jednoznacznie pokazują że trening propriocepcji na niestabilnym podłożu redukuje ryzyko nawrotu o 60%.", "Trening równowagi wyraźnie zmniejsza ryzyko kolejnego skręcenia."],
]
const db = new pg.Client({ connectionString: process.env.DATABASE_URL })
await db.connect()
const q = async (s, a) => (await db.query(s, a)).rows
if (process.argv.includes("--rollback")) {
  const b = JSON.parse(readFileSync(backupPath, "utf8"))
  await db.query("begin")
  await q("delete from patient_program_content where id = any($1)", [b.dopiete])
  for (const f of b.fazy) await q("update protocol_phases set patient_intro=$1 where id=$2", [f.patient_intro, f.id])
  await db.query("commit"); await db.end(); console.log("cofnięto"); process.exit(0)
}
const b = existsSync(backupPath) ? JSON.parse(readFileSync(backupPath, "utf8")) : { dopiete: [], fazy: [] }
await db.query("begin")
for (const [prot, stare, nowe] of ZDANIA) {
  const rows = await q(`select f.id, f.patient_intro from protocol_phases f join rehabilitation_protocols p on p.id=f.protocol_id where p.name like $1 and position($2 in f.patient_intro) > 0`, [prot, stare])
  for (const r of rows) {
    if (!b.fazy.some((x) => x.id === r.id)) b.fazy.push(r)
    await q("update protocol_phases set patient_intro=$1 where id=$2", [r.patient_intro.replace(stare, nowe), r.id])
  }
  console.log(prot, "zdań zmienionych:", rows.length)
}
const add = await q(`insert into patient_program_content (program_id, content_id, "order")
  select distinct pp.id, e.id, 0 from patient_programs pp
  join protocol_phases f on f.template_id = pp.template_id
  join rehabilitation_protocols p on p.id = f.protocol_id
  join educational_content e on e.name = 'Przewodnik — ' || p.name
  where pp.status = 'active' and not exists (select 1 from patient_program_content x join educational_content y on y.id = x.content_id
    where x.program_id = pp.id and y.name like 'Przewodnik%') returning id`)
b.dopiete.push(...add.map((r) => r.id))
writeFileSync(backupPath, JSON.stringify(b, null, 1))
await db.query("commit")
console.log("dopięto przewodników:", add.length)
await db.end()
