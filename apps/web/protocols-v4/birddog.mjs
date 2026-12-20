// Bird-Dog Physitrack → własny Ptak-pies (R2): zgięcie przy CPPS/skoliozie/hiperlordozie, wyprost przy dyskach i lędźwiach.
//   node --env-file=.env.local protocols-v4/birddog.mjs apply | rollback
import pg from "pg"
import { readFileSync, writeFileSync, existsSync, renameSync } from "fs"
import { fileURLToPath } from "url"
const BACKUP = fileURLToPath(new URL("../../../docs/audyt/birddog-backup.json", import.meta.url))
const db = new pg.Client({ connectionString: process.env.DATABASE_URL }); await db.connect()
const q = async (s, a) => (await db.query(s, a)).rows
const id = async (p) => (await q(`select id::text from exercises where id::text like $1`, [p + "%"]))[0].id
const PT = await id("20d094a9"), FLEX = await id("cf8d3c40"), EXT = await id("67871273")
const pick = (name) => (/skolioz|cpps|dolny skrzy|kręgozmyk|hiperlordoz/i.test(name) ? FLEX : EXT)
try {
  if (process.argv[2] === "apply") {
    if (existsSync(BACKUP)) throw new Error("Kopia istnieje — najpierw rollback")
    const tpl = await q(`select i.id::text, t.name from program_template_items i join program_templates t on t.id=i.template_id where i.exercise_id=$1`, [PT])
    const pat = await q(`select pi.id::text, pp.name from patient_program_items pi join patient_programs pp on pp.id=pi.program_id where pi.exercise_id=$1 and pp.status='active'`, [PT])
    writeFileSync(BACKUP, JSON.stringify({ created_at: new Date().toISOString(), from: PT, tpl, pat }, null, 1))
    await db.query("begin")
    for (const r of tpl) await db.query(`update program_template_items set exercise_id=$2 where id=$1`, [r.id, pick(r.name)])
    for (const r of pat) await db.query(`update patient_program_items set exercise_id=$2 where id=$1`, [r.id, pick(r.name)])
    await db.query("commit")
    for (const r of [...tpl.map((x) => ["szablon", x]), ...pat.map((x) => ["pacjent", x])]) console.log(r[0], pick(r[1].name) === FLEX ? "ZGIĘCIE " : "WYPROST ", r[1].name)
  } else if (process.argv[2] === "rollback") {
    const b = JSON.parse(readFileSync(BACKUP))
    await db.query("begin")
    for (const r of b.tpl) await db.query(`update program_template_items set exercise_id=$2 where id=$1`, [r.id, b.from])
    for (const r of b.pat) await db.query(`update patient_program_items set exercise_id=$2 where id=$1`, [r.id, b.from])
    await db.query("commit")
    renameSync(BACKUP, BACKUP.replace(".json", `.przywrocony-${Date.now()}.json`))
    console.log("rollback ok")
  } else throw new Error("apply | rollback")
} catch (e) { await db.query("rollback").catch(() => {}); throw e } finally { await db.end() }
