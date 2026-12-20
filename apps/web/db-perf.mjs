// Wydajność bazy: indeksy na kluczach obcych + RLS z (select auth.uid()) zamiast auth.uid() liczonego per wiersz.
//   node --env-file=.env.local db-perf.mjs             zastosuj (w transakcji, z weryfikacją widoczności wierszy)
//   node --env-file=.env.local db-perf.mjs --rollback  przywróć polityki i usuń dodane indeksy
import { readFileSync, writeFileSync, existsSync } from "node:fs"
import { fileURLToPath } from "node:url"
import pg from "pg"

const backupPath = fileURLToPath(new URL("../../docs/audyt/rls-perf-backup.json", import.meta.url))
const db = new pg.Client({ connectionString: process.env.DATABASE_URL }); await db.connect()
const q = async (s, a) => (await db.query(s, a)).rows
const ident = (s) => '"' + s.replace(/"/g, '""') + '"'

if (process.argv[2] === "--rollback") {
  const b = JSON.parse(readFileSync(backupPath, "utf8"))
  await q("begin")
  for (const p of b.policies) {
    let sql = `alter policy ${ident(p.policyname)} on public.${ident(p.tablename)}`
    if (p.qual) sql += ` using (${p.qual})`
    if (p.with_check) sql += ` with check (${p.with_check})`
    await q(sql)
  }
  for (const i of b.indexes) await q(`drop index if exists public.${ident(i)}`)
  await q("commit")
  console.log("przywrócono polityk:", b.policies.length, "| usunięto indeksów:", b.indexes.length)
  await db.end(); process.exit(0)
}

// --- co widzi każdy użytkownik (do porównania przed/po) ---
const tables = (await q("select tablename from pg_tables where schemaname='public' and rowsecurity order by 1")).map((r) => r.tablename)
const users = (await q("select distinct practitioner_id::text id from patients where practitioner_id is not null")).map((r) => r.id)
const snapshot = async () => {
  const out = {}
  for (const u of [null, ...users]) for (const t of tables) {
    await q("savepoint s")
    await q("set local role " + (u ? "authenticated" : "anon"))
    await q("select set_config('request.jwt.claims', $1, true)", [JSON.stringify(u ? { sub: u, role: "authenticated" } : { role: "anon" })])
    try { out[`${u}|${t}`] = (await q(`select count(*)::int n from public.${ident(t)}`))[0].n }
    catch (e) { out[`${u}|${t}`] = "ERR " + e.code }
    await q("rollback to savepoint s")
  }
  return out
}

await q("begin")
const before = await snapshot()

// --- 1) indeksy na kluczach obcych bez indeksu ---
const fks = await q(`select c.conrelid::regclass::text tbl, a.attname col from pg_constraint c
  join pg_attribute a on a.attrelid=c.conrelid and a.attnum=c.conkey[1]
  where c.contype='f' and c.connamespace='public'::regnamespace and array_length(c.conkey,1)=1
    and not exists (select 1 from pg_index i where i.indrelid=c.conrelid and i.indkey[0]=c.conkey[1])`)
const indexes = []
for (const { tbl, col } of fks) {
  const name = `idx_${tbl}_${col}`.slice(0, 63)
  await q(`create index if not exists ${ident(name)} on public.${ident(tbl)} (${ident(col)})`)
  indexes.push(name)
}

// --- 2) RLS: auth.uid() -> (select auth.uid()) ---
const wrap = (s) => s && s.replace(/(?<!SELECT )auth\.uid\(\)/g, "(select auth.uid())")
const policies = (await q("select tablename, policyname, qual, with_check from pg_policies where schemaname='public'"))
  .filter((p) => wrap(p.qual) !== p.qual || wrap(p.with_check) !== p.with_check)
for (const p of policies) {
  let sql = `alter policy ${ident(p.policyname)} on public.${ident(p.tablename)}`
  if (p.qual) sql += ` using (${wrap(p.qual)})`
  if (p.with_check) sql += ` with check (${wrap(p.with_check)})`
  await q(sql)
}

// --- weryfikacja: każdy widzi dokładnie to samo ---
const after = await snapshot()
const diff = Object.keys(before).filter((k) => before[k] !== after[k])
if (diff.length) {
  await q("rollback")
  console.error("RÓŻNICA w widoczności — wycofano wszystko:", diff.slice(0, 10).map((k) => `${k}: ${before[k]} -> ${after[k]}`))
  await db.end(); process.exit(1)
}
await q("commit")
if (!existsSync(backupPath)) writeFileSync(backupPath, JSON.stringify({ policies, indexes }, null, 1))
console.log(`indeksy: ${indexes.length} | polityki RLS: ${policies.length} | sprawdzono ${users.length + 1} użytkowników × ${tables.length} tabel — identycznie`)
await db.end()
