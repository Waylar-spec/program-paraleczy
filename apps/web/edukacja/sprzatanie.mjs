// Porządki w materiałach edukacyjnych (20.12.2026):
//  1) odpina stare PDF-y od protokołów, które mają przewodnik na ten sam temat (faza + szablon fazy),
//  2) scala duplikaty: Skolioza (zostaje wersja Schroth), dieta jelitowa (zostaje "Protokół odbudowy jelit"),
//  3) poprawia mylący tytuł PFPS.
//   node --env-file=.env.local edukacja/sprzatanie.mjs             zastosuj
//   node --env-file=.env.local edukacja/sprzatanie.mjs --rollback  przywróć
import { readFileSync, writeFileSync, existsSync } from "node:fs"
import { fileURLToPath } from "node:url"
import pg from "pg"

const backupPath = fileURLToPath(new URL("../../../docs/audyt/edukacja-sprzatanie-backup.json", import.meta.url))
const db = new pg.Client({ connectionString: process.env.DATABASE_URL }); await db.connect()
const q = async (s, a) => (await db.query(s, a)).rows

// protokół (początek nazwy) -> stare materiały do odpięcia (dokładne nazwy)
const DETACH = {
  "ACL — Leczenie Zachowawcze": ["Uraz ACL"],
  "Ból Przedni Kolana": ["PFPS Kolano Skoczka"],
  "Cervicogenny Ból Głowy": ["Migrena I Bole Glowy"],
  "Fasciitis Plantaris": ["Zapalenie Powezi Podeszwowej"],
  "Gonartroza": ["Zwyrodnienie Stawow"],
  "Impingement + Tendinopatia Stożka": ["Stozek Rotatorow"],
  "Koksartroza": ["Bol Biodra Koksartroza", "Zwyrodnienie Stawow"],
  "Łąkotka": ["Pekniecie Lakotki"],
  "Niestabilność Stawu Skokowego": ["Skrecenie Kostki Bocznej"],
  "Nieswoiste Bóle Szyi": ["Bol Szyjny I Karku"],
  "Po Rekonstrukcji ACL": ["Rehabilitacja Po ACL", "Uraz ACL"],
  "Rwa Kulszowa / Radikulopatia": ["Rwa Kulszowa"],
  "Tendinopatia Achillesa": ["Tendinopatia Achillesa"],
  "Tendinopatia Pośladkowa": ["Zapalenie Kaletki Kretarzowej"],
  "Tendinopatia Rzepki": ["PFPS Kolano Skoczka"],
  "Zamrożony Bark": ["Zamrozony Bark"],
}
const MERGE = [ // [usuń, zostaw]
  ["de46c705", "76c025e0"], // Skolioza (ogólna) -> Skolioza Edukacja (Schroth)
  ["16fc1472", "2f767c97"], // 12 week dieta (link) -> Protokół odbudowy jelit 12 tygodni
]
const RENAME = { "PFPS Kolano Skoczka": "Ból przedni kolana (PFP)" }

if (process.argv[2] === "--rollback") {
  const b = JSON.parse(readFileSync(backupPath, "utf8"))
  await q("begin")
  for (const e of b.deletedContent) await q("insert into educational_content select * from json_populate_record(null::educational_content, $1) on conflict (id) do nothing", [JSON.stringify(e)])
  for (const [t, rows] of Object.entries(b.deletedRows)) for (const r of rows) await q(`insert into ${t} select * from json_populate_record(null::${t}, $1) on conflict (id) do nothing`, [JSON.stringify(r)])
  for (const r of b.updatedPatientRows) await q("update patient_program_content set content_id=$1 where id=$2", [r.content_id, r.id])
  for (const r of b.renamed) await q("update educational_content set name=$1 where id=$2", [r.name, r.id])
  await q("commit")
  console.log("przywrócono")
  await db.end(); process.exit(0)
}

const content = await q("select id::text, name from educational_content")
const byName = (n) => { const m = content.filter((c) => c.name === n); if (m.length !== 1) throw new Error(`materiał "${n}": ${m.length}`); return m[0].id }
const byPrefix = (p) => { const m = content.filter((c) => c.id.startsWith(p)); if (m.length !== 1) throw new Error(`prefix ${p}: ${m.length}`); return m[0].id }
const protocols = await q("select id::text, name from rehabilitation_protocols")

const b = { deletedRows: { protocol_phase_content: [], program_template_content: [], patient_program_content: [] }, deletedContent: [], updatedPatientRows: [], renamed: [] }
const del = async (table, where, args) => { const rows = await q(`delete from ${table} where ${where} returning *`, args); b.deletedRows[table].push(...rows); return rows.length }

await q("begin")
// 1) odpięcie od protokołów
let nPhase = 0, nTpl = 0
for (const [prefix, names] of Object.entries(DETACH)) {
  const prot = protocols.filter((p) => p.name.startsWith(prefix))
  if (prot.length !== 1) throw new Error(`protokół "${prefix}": ${prot.length}`)
  const phases = await q("select id, template_id from protocol_phases where protocol_id=$1", [prot[0].id])
  for (const n of names) {
    const cid = byName(n)
    nPhase += await del("protocol_phase_content", "content_id=$1 and phase_id = any($2)", [cid, phases.map((p) => p.id)])
    nTpl += await del("program_template_content", "content_id=$1 and template_id = any($2)", [cid, phases.map((p) => p.template_id).filter(Boolean)])
  }
}
// 2) scalenie duplikatów
let nPat = 0
for (const [dropP, keepP] of MERGE) {
  const drop = byPrefix(dropP), keep = byPrefix(keepP)
  // pacjent ma już wersję docelową -> usuń duplikat; nie ma -> przepnij
  nPat += await del("patient_program_content", "content_id=$1 and program_id in (select program_id from patient_program_content where content_id=$2)", [drop, keep])
  const upd = await q("select id, content_id from patient_program_content where content_id=$1", [drop])
  b.updatedPatientRows.push(...upd)
  await q("update patient_program_content set content_id=$1 where content_id=$2", [keep, drop])
  nPat += upd.length
  // szablony: usuń duplikat (dodaj docelowy, jeśli go tam nie ma)
  for (const r of await q("select template_id from program_template_content where content_id=$1", [drop]))
    if (!(await q("select 1 from program_template_content where template_id=$1 and content_id=$2", [r.template_id, keep])).length)
      await q(`insert into program_template_content (template_id, content_id, "order") values ($1,$2,0)`, [r.template_id, keep])
  nTpl += await del("program_template_content", "content_id=$1", [drop])
  nPhase += await del("protocol_phase_content", "content_id=$1", [drop])
  b.deletedContent.push(...(await q("delete from educational_content where id=$1 returning *", [drop])))
}
// 3) tytuły
for (const [from, to] of Object.entries(RENAME)) {
  const id = byName(from)
  b.renamed.push({ id, name: from })
  await q("update educational_content set name=$1 where id=$2", [to, id])
}
await q("commit")
if (!existsSync(backupPath)) writeFileSync(backupPath, JSON.stringify(b, null, 1))
console.log(`odpięto od faz: ${nPhase}, od szablonów: ${nTpl} | pozycje pacjentów scalone: ${nPat} | usunięte duplikaty: ${b.deletedContent.length} | zmiana nazwy: ${b.renamed.length}`)
await db.end()
