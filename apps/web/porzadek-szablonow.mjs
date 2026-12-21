// Porządek okolicy ciała w szablonach programów (program_templates.body_part) — ta sama lista co ćwiczenia i protokoły.
// Uruchamiaj z apps/web:
//   node --env-file=.env.local porzadek-szablonow.mjs            → podgląd
//   node --env-file=.env.local porzadek-szablonow.mjs --apply    → kopia do docs/audyt/szablony-porzadek-backup.json + zmiany
//   node --env-file=.env.local porzadek-szablonow.mjs --rollback → przywraca wartości z kopii
import fs from "fs"
import { createClient } from "@supabase/supabase-js"

const BACKUP = "../../docs/audyt/szablony-porzadek-backup.json"
const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } })
const mode = process.argv.includes("--apply") ? "apply" : process.argv.includes("--rollback") ? "rollback" : "dry"

// Zamiany całych wartości
const BY_VALUE = {
  "Stopa": "Stopa / Kostka",
  "Staw skokowy": "Stopa / Kostka",
  "Ścięgno Achillesa": "Stopa / Kostka",
  "Kręgosłup": "Kręgosłup piersiowy", // wszystkie 3 to skolioza (Schroth) — ćwiczenia głównie piersiowe
  "Stabilizacja": "Kręgosłup lędźwiowy", // „Core i stabilizacja” — 6 z 8 ćwiczeń lędźwiowych
  "Neurodynamika": "Całe ciało", // mobilizacje nerwów kończyny górnej i dolnej
}

async function update(id, body_part) {
  const { error, count } = await sb.from("program_templates").update({ body_part }, { count: "exact" }).eq("id", id)
  if (error) throw new Error(`${id}: ${error.message}`)
  if (count !== 1) throw new Error(`${id}: zaktualizowano ${count} wierszy`)
}

if (mode === "rollback") {
  const backup = JSON.parse(fs.readFileSync(BACKUP, "utf8"))
  for (const r of backup) await update(r.id, r.body_part)
  console.log(`↩︎ przywrócono ${backup.length} szablonów`)
  process.exit(0)
}

const { data, error } = await sb.from("program_templates").select("id,name,body_part").in("body_part", Object.keys(BY_VALUE))
if (error) throw error
for (const t of data) console.log(`  ${t.name}: ${t.body_part} → ${BY_VALUE[t.body_part]}`)
console.log(`do zmiany: ${data.length}`)
if (mode === "dry") process.exit(0)

fs.writeFileSync(BACKUP, JSON.stringify(data, null, 1))
for (const t of data) await update(t.id, BY_VALUE[t.body_part])
console.log(`✓ zmieniono ${data.length} szablonów, kopia: ${BACKUP}`)
