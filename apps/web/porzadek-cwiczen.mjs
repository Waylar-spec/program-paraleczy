// Porządek metadanych ćwiczeń: body_part, category, difficulty (plan w docs/audyt/cwiczenia-porzadek-zmiany.json).
// Uruchamiaj z apps/web:
//   node --env-file=.env.local porzadek-cwiczen.mjs            → podgląd (nic nie zmienia)
//   node --env-file=.env.local porzadek-cwiczen.mjs --apply    → kopia do docs/audyt/cwiczenia-porzadek-backup.json + zmiany
//   node --env-file=.env.local porzadek-cwiczen.mjs --rollback → przywraca wartości z kopii
import fs from "fs"
import { createClient } from "@supabase/supabase-js"

const PLAN = "../../docs/audyt/cwiczenia-porzadek-zmiany.json"
const BACKUP = "../../docs/audyt/cwiczenia-porzadek-backup.json"
const FIELDS = "id,name,body_part,category,difficulty"
const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } })
const mode = process.argv.includes("--apply") ? "apply" : process.argv.includes("--rollback") ? "rollback" : "dry"

async function current(ids) {
  const out = []
  for (let i = 0; i < ids.length; i += 200) {
    const { data, error } = await sb.from("exercises").select(FIELDS).in("id", ids.slice(i, i + 200))
    if (error) throw error
    out.push(...data)
  }
  return new Map(out.map(r => [r.id, r]))
}

async function update(id, set) {
  const { error, count } = await sb.from("exercises").update(set, { count: "exact" }).eq("id", id)
  if (error) throw new Error(`${id}: ${error.message}`)
  if (count !== 1) throw new Error(`${id}: zaktualizowano ${count} wierszy`)
}

if (mode === "rollback") {
  const backup = JSON.parse(fs.readFileSync(BACKUP, "utf8"))
  for (const r of backup) await update(r.id, { body_part: r.body_part, category: r.category, difficulty: r.difficulty })
  console.log(`↩︎ przywrócono ${backup.length} ćwiczeń z kopii`)
  process.exit(0)
}

const plan = JSON.parse(fs.readFileSync(PLAN, "utf8"))
const now = await current(plan.map(p => p.id))
// Bezpiecznik: ćwiczenie zmienione od czasu audytu nie jest nadpisywane.
const stale = plan.filter(p => { const r = now.get(p.id); return !r || ["body_part", "category", "difficulty"].some(k => r[k] !== p.before[k]) })
const todo = plan.filter(p => !stale.includes(p))
console.log(`plan: ${plan.length} | do zmiany: ${todo.length} | pominięte (zmienione/usunięte od audytu): ${stale.length}`)
for (const s of stale) console.log("  pominięte:", s.name)
if (mode === "dry") process.exit(0)

fs.writeFileSync(BACKUP, JSON.stringify(todo.map(p => now.get(p.id)), null, 1))
console.log(`kopia: ${BACKUP}`)
let done = 0
for (const p of todo) { await update(p.id, p.set); done++ }
console.log(`✓ zmieniono ${done} ćwiczeń`)
