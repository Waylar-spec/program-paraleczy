// Fazy protokołów v4: nazwy, cele, zasady + kryteria przejścia (protocols-v4/kryteria.py → przebuduj.py).
//   node --env-file=.env.local protocols-v4/fazy.mjs apply     # kopia → zmiany w jednej transakcji
//   node --env-file=.env.local protocols-v4/fazy.mjs rollback  # przywraca z kopii
import pg from "pg"
import { readFileSync, writeFileSync, existsSync, renameSync } from "fs"
import { fileURLToPath } from "url"

const NEW = JSON.parse(readFileSync(new URL("./fazy_nowe.json", import.meta.url)))
const BACKUP = fileURLToPath(new URL("../../../docs/audyt/fazy-v4-backup.json", import.meta.url))
const FIELDS = ["name", "description", "goals", "rules"]
const db = new pg.Client({ connectionString: process.env.DATABASE_URL })
await db.connect()
const cmd = process.argv[2]

try {
  if (cmd === "apply") {
    if (existsSync(BACKUP)) throw new Error("Kopia już istnieje — najpierw rollback")
    const ids = Object.keys(NEW)
    const old = (await db.query(`select id::text, name, description, goals, rules from protocol_phases where id = any($1::uuid[])`, [ids])).rows
    if (old.length !== ids.length) throw new Error(`W bazie ${old.length} z ${ids.length} faz`)
    writeFileSync(BACKUP, JSON.stringify({ created_at: new Date().toISOString(), phases: old }, null, 1))
    await db.query("begin")
    for (const [id, v] of Object.entries(NEW)) {
      const keys = FIELDS.filter((f) => f in v)
      await db.query(`update protocol_phases set ${keys.map((k, i) => `${k} = $${i + 2}`).join(", ")} where id = $1`, [id, ...keys.map((k) => v[k])])
    }
    await db.query("commit")
    console.log(`apply: ${ids.length} faz, kopia docs/audyt/fazy-v4-backup.json`)
  } else if (cmd === "rollback") {
    const b = JSON.parse(readFileSync(BACKUP))
    await db.query("begin")
    for (const p of b.phases)
      await db.query(`update protocol_phases set name=$2, description=$3, goals=$4, rules=$5 where id=$1`, [p.id, p.name, p.description, p.goals, p.rules])
    await db.query("commit")
    renameSync(BACKUP, BACKUP.replace(".json", `.przywrocony-${Date.now()}.json`))
    console.log(`rollback: ${b.phases.length} faz`)
  } else throw new Error("apply | rollback")
} catch (e) {
  await db.query("rollback").catch(() => {})
  throw e
} finally {
  await db.end()
}
