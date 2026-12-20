// Ujednolica suplementy w protokołach do 3–5 sztuk (protocol_supplements).
//   node --env-file=.env.local media-migration/suple-protokoly.mjs            zastosuj
//   node --env-file=.env.local media-migration/suple-protokoly.mjs --rollback przywróć z kopii
import { readFileSync, writeFileSync, existsSync } from "node:fs"
import { fileURLToPath } from "node:url"
import pg from "pg"

const backupPath = fileURLToPath(new URL("../../../docs/audyt/suple-protokoly-backup.json", import.meta.url))

// prefiks nazwy protokołu -> { add: [...], drop: [...] } (nazwy produktów z tabeli supplements)
const PLAN = {
  "ACL — Leczenie Zachowawcze": { add: ["BICAPS collagen", "BICAPS C 1000", "BICAPS D3 4000", "OLICAPS omega 3"] },
  "Po Rekonstrukcji ACL": { add: ["BICAPS collagen", "BICAPS C 1000", "BICAPS D3 4000", "OLICAPS omega 3", "POWDER creatine"] },
  "Przepuklina Dysku Lędźwiowego": { add: ["BICAPS B complex", "BICAPS curcumin", "BICAPS mag B6", "BICAPS K2 D3", "OLICAPS omega 3"] },
  "Ból Przedni Biodra": { drop: ["BICAPS MSM"] },
  "Fasciitis Plantaris": { drop: ["BICAPS MSM"] },
  "Koślawe Kolana — Dorosły": { drop: ["BICAPS glucosamine"] },
  "Niestabilność Stawu Skokowego": { drop: ["BICAPS diosmin"] },
  "Tendinopatia Pośladkowa": { drop: ["BICAPS collagen max"] },
  "Ból Przedni Kolana": { drop: ["BICAPS glucosamine", "BICAPS mag chelate"] },
  "Gonartroza": { drop: ["BICAPS D3 4000", "BICAPS MSM"] },
  "Koksartroza": { drop: ["BICAPS D3 4000", "BICAPS MSM"] },
  "Tendinopatia Achillesa": { drop: ["BICAPS collagen max", "BICAPS boswellia"] },
}

const db = new pg.Client({ connectionString: process.env.DATABASE_URL })
await db.connect()
const q = async (s, a) => (await db.query(s, a)).rows

if (process.argv.includes("--rollback")) {
  const b = JSON.parse(readFileSync(backupPath, "utf8"))
  await db.query("begin")
  for (const pid of b.protocols) await q("delete from protocol_supplements where protocol_id=$1", [pid])
  for (const r of b.rows) await q("insert into protocol_supplements (id, protocol_id, supplement_id, notes, created_at) values ($1,$2,$3,$4,$5)", [r.id, r.protocol_id, r.supplement_id, r.notes, r.created_at])
  await db.query("commit")
  console.log("przywrócono", b.rows.length, "pozycji")
  process.exit(0)
}

const sup = async (name) => {
  const [s] = await q("select id from supplements where name=$1 and is_active", [name])
  if (!s) throw new Error("brak aktywnego suplementu: " + name)
  return s.id
}
const protocols = []
for (const prefix of Object.keys(PLAN)) {
  const rows = await q("select id, name from rehabilitation_protocols where name like $1", [prefix + "%"])
  if (rows.length !== 1) throw new Error(`protokół "${prefix}": ${rows.length} trafień`)
  protocols.push({ ...rows[0], ...PLAN[prefix] })
}
const before = await q("select * from protocol_supplements where protocol_id = any($1)", [protocols.map((p) => p.id)])
if (!existsSync(backupPath)) writeFileSync(backupPath, JSON.stringify({ protocols: protocols.map((p) => p.id), rows: before }, null, 1))

await db.query("begin")
for (const p of protocols) {
  for (const n of p.drop ?? []) await q("delete from protocol_supplements where protocol_id=$1 and supplement_id=$2", [p.id, await sup(n)])
  for (const n of p.add ?? []) {
    const sid = await sup(n)
    if (!(await q("select 1 from protocol_supplements where protocol_id=$1 and supplement_id=$2", [p.id, sid])).length)
      await q("insert into protocol_supplements (protocol_id, supplement_id) values ($1,$2)", [p.id, sid])
  }
  const [{ n }] = await q("select count(*)::int n from protocol_supplements where protocol_id=$1", [p.id])
  if (n < 3 || n > 5) throw new Error(`${p.name}: ${n} suplementów`)
  console.log(n, p.name)
}
await db.query("commit")
await db.end()
