// Scalanie zduplikowanych ćwiczeń wg docs/audyt/duplikaty-plan.json (keeper ← dups).
// Każda pozycja w szablonach, programach pacjentów i zgłoszeniach pacjentów, która wskazuje na duplikat,
// zostaje przepięta na ćwiczenie, które zostaje; dopiero potem duplikat jest usuwany.
// Historia wykonania (patient_exercise_logs) wisi na pozycji programu, więc zostaje nietknięta.
//
// Uruchamiaj z apps/web:
//   node --env-file=.env.local scal-duplikaty.mjs            → podgląd (nic nie zmienia)
//   node --env-file=.env.local scal-duplikaty.mjs --apply    → kopia do docs/audyt/duplikaty-backup.json + scalanie
//   node --env-file=.env.local scal-duplikaty.mjs --rollback → odtwarza usunięte ćwiczenia i przepina pozycje z powrotem
//   dodaj --plan ../../docs/audyt/<plan>.json, żeby użyć innego planu (np. duplikaty-plan-2.json)
import fs from "fs"
import { createClient } from "@supabase/supabase-js"

// --plan <plik> pozwala puścić kolejny przebieg; kopia ląduje obok planu jako <plan>-backup.json
const planArg = process.argv.indexOf("--plan")
const PLAN = planArg > 0 ? process.argv[planArg + 1] : "../../docs/audyt/duplikaty-plan.json"
const BACKUP = PLAN === "../../docs/audyt/duplikaty-plan.json" ? "../../docs/audyt/duplikaty-backup.json" : PLAN.replace(/\.json$/, "-backup.json")
const REFS = ["program_template_items", "patient_program_items", "patient_exercise_feedback"]
const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } })
const mode = process.argv.includes("--apply") ? "apply" : process.argv.includes("--rollback") ? "rollback" : "dry"
if (mode === "apply" && fs.existsSync(BACKUP)) throw new Error(`kopia ${BACKUP} już istnieje — ten plan był już zastosowany`)

const ok = ({ error }, what) => { if (error) throw new Error(`${what}: ${error.message}`) }

async function repoint(table, itemIds, exerciseId) {
  for (let i = 0; i < itemIds.length; i += 200) {
    const chunk = itemIds.slice(i, i + 200)
    const r = await sb.from(table).update({ exercise_id: exerciseId }, { count: "exact" }).in("id", chunk)
    ok(r, `${table} → ${exerciseId}`)
    if (r.count !== chunk.length) throw new Error(`${table}: przepięto ${r.count} z ${chunk.length}`)
  }
}

if (mode === "rollback") {
  const backup = JSON.parse(fs.readFileSync(BACKUP, "utf8"))
  for (const g of backup) {
    for (const d of g.dups) {
      ok(await sb.from("exercises").insert(d.row), `odtworzenie ${d.row.name}`)
      for (const t of REFS) await repoint(t, d.refs[t], d.row.id)
    }
    ok(await sb.from("exercises").update({ is_favorite: g.keeperWasFavorite }).eq("id", g.keeperId), "ulubione")
  }
  console.log(`↩︎ odtworzono ${backup.reduce((a, g) => a + g.dups.length, 0)} ćwiczeń`)
  process.exit(0)
}

const plan = JSON.parse(fs.readFileSync(PLAN, "utf8"))

// 1. Zbierz komplet danych do kopii, zanim cokolwiek się zmieni.
const backup = []
for (const g of plan) {
  const ids = [g.keeper.id, ...g.dups.map(d => d.id)]
  const ex = await sb.from("exercises").select("*").in("id", ids)
  ok(ex, "exercises")
  const byId = new Map(ex.data.map(r => [r.id, r]))
  const keeper = byId.get(g.keeper.id)
  if (!keeper) throw new Error(`brak ćwiczenia, które ma zostać: ${g.keeper.name}`)
  const dups = []
  for (const d of g.dups) {
    const row = byId.get(d.id)
    if (!row) { console.log(`  (już nie ma: ${d.name})`); continue }
    const refs = {}
    for (const t of REFS) {
      const r = await sb.from(t).select("id").eq("exercise_id", d.id)
      ok(r, t)
      refs[t] = r.data.map(x => x.id)
    }
    dups.push({ row, refs })
  }
  backup.push({ keeperId: keeper.id, keeperName: keeper.name, keeperWasFavorite: keeper.is_favorite, dups })
}
const n = (t) => backup.reduce((a, g) => a + g.dups.reduce((b, d) => b + d.refs[t].length, 0), 0)
console.log(`grup: ${backup.length} | do usunięcia: ${backup.reduce((a, g) => a + g.dups.length, 0)} | przepięcia: szablony ${n(REFS[0])}, programy pacjentów ${n(REFS[1])}, zgłoszenia ${n(REFS[2])}`)
if (mode === "dry") process.exit(0)

fs.writeFileSync(BACKUP, JSON.stringify(backup, null, 1))
console.log(`kopia: ${BACKUP}`)

// 2. Przepnij, przenieś gwiazdkę, sprawdź że nic nie wskazuje na duplikat, usuń.
let deleted = 0
for (const g of backup) {
  for (const d of g.dups) {
    for (const t of REFS) await repoint(t, d.refs[t], g.keeperId)
    for (const t of REFS) {
      const r = await sb.from(t).select("id", { count: "exact", head: true }).eq("exercise_id", d.row.id)
      ok(r, t)
      if (r.count) throw new Error(`${d.row.name}: w ${t} nadal ${r.count} odwołań — przerywam przed usunięciem`)
    }
    if (d.row.is_favorite && !g.keeperWasFavorite) ok(await sb.from("exercises").update({ is_favorite: true }).eq("id", g.keeperId), "ulubione")
    const del = await sb.from("exercises").delete({ count: "exact" }).eq("id", d.row.id)
    ok(del, `usunięcie ${d.row.name}`)
    if (del.count !== 1) throw new Error(`${d.row.name}: usunięto ${del.count}`)
    deleted++
  }
  console.log(`✓ ${g.keeperName} ← ${g.dups.map(d => d.row.name).join("; ")}`)
}
console.log(`\n✅ usunięto ${deleted} duplikatów`)
