// Protokoły: na starcie tylko 1 krótki kwestionariusz okolicy. Wywiad zdrowotny robi terapeuta na wizycie.
//   node --env-file=.env.local protocols-v4/ankiety.mjs apply | rollback
import pg from "pg"
import { readFileSync, writeFileSync, existsSync, renameSync } from "fs"
import { fileURLToPath } from "url"
const BACKUP = fileURLToPath(new URL("../../../docs/audyt/ankiety-v4-backup.json", import.meta.url))
const db = new pg.Client({ connectionString: process.env.DATABASE_URL }); await db.connect()
// Szablony faz protokołów
const TPL = `select ts.* from program_template_surveys ts join protocol_phases ph on ph.template_id = ts.template_id join surveys s on s.id = ts.survey_id`
const WHERE = `(s.name ilike 'Wywiad przed rozpocz%')
  or (s.name ilike 'ACL-RSI%' and ts.schedule = 'on_start')
  or (s.name ilike 'VAS%' and ph.protocol_id = (select id from rehabilitation_protocols where name ilike 'Nieswoiste Bóle Kręgosłupa Lędźwiowego%'))`
try {
  if (process.argv[2] === "apply") {
    if (existsSync(BACKUP)) throw new Error("Kopia istnieje — najpierw rollback")
    const tpl = (await db.query(`${TPL} where ${WHERE}`)).rows
    const phase = (await db.query(`select c.* from protocol_phase_content c join surveys s on s.id = c.survey_id where s.name ilike 'Wywiad przed rozpocz%'`)).rows
    writeFileSync(BACKUP, JSON.stringify({ created_at: new Date().toISOString(), tpl, phase }, null, 1))
    await db.query("begin")
    await db.query(`delete from program_template_surveys where id = any($1::uuid[])`, [tpl.map((r) => r.id)])
    await db.query(`delete from protocol_phase_content where id = any($1::uuid[])`, [phase.map((r) => r.id)])
    await db.query("commit")
    console.log(`apply: usunięto ${tpl.length} ankiet z szablonów faz, ${phase.length} z treści faz`)
  } else if (process.argv[2] === "rollback") {
    const b = JSON.parse(readFileSync(BACKUP))
    await db.query("begin")
    for (const r of b.tpl) { const k = Object.keys(r); await db.query(`insert into program_template_surveys (${k.join(",")}) values (${k.map((_, i) => "$" + (i + 1)).join(",")})`, k.map((x) => r[x])) }
    for (const r of b.phase) { const k = Object.keys(r); await db.query(`insert into protocol_phase_content (${k.join(",")}) values (${k.map((_, i) => "$" + (i + 1)).join(",")})`, k.map((x) => r[x])) }
    await db.query("commit")
    renameSync(BACKUP, BACKUP.replace(".json", `.przywrocony-${Date.now()}.json`))
    console.log(`rollback: ${b.tpl.length} + ${b.phase.length}`)
  } else throw new Error("apply | rollback")
} catch (e) { await db.query("rollback").catch(() => {}); throw e } finally { await db.end() }
