// Dodaje „Oddech koherencyjny” (5 min, raz dziennie) na końcu szablonów bólowych.
// node --env-file=.env.local koherencja-szablony.mjs [--apply | --rollback]
import { createClient } from "@supabase/supabase-js"
import { readFileSync, writeFileSync } from "node:fs"
const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY)
const PLIK = "../../docs/audyt/koherencja-szablony-dodane.json"
const EX = "750c80a8-c789-4340-bcdb-6b7bb676173e"
const ok = ({ data, error }) => { if (error) throw error; return data }
if (process.argv.includes("--rollback")) {
  ok(await sb.from("program_template_items").delete().in("id", JSON.parse(readFileSync(PLIK, "utf8")).map((r) => r.id)))
  console.log("✓ cofnięto"); process.exit(0)
}
const SZABLONY = [
  "Cervicogenny Ból Głowy (CGH) 2", "Cervicogenny Ból Głowy · Faza 3 — Utrzymanie",
  "NLBP faza 2", "Nieswoiste Bóle Kręgosłupa Lędźwiowego · Faza 3 — Utrzymanie", "NLBP faza 4",
  "Nieswoiste Bóle Szyi · Faza 3 — Utrzymanie", "NLBP szyja faza 4", "Radikulopatia Szyjna 2",
  "Rwa Kulszowa / Radikulopatia Lędźwiowa · Faza 3 — Utrzymanie", "Przepuklina dysku · Faza 3 — Utrzymanie",
]
const nowe = []
for (const name of SZABLONY) {
  const t = ok(await sb.from("program_templates").select("id, program_template_items(order, exercise_id)").eq("name", name))
  if (t.length !== 1) throw new Error(`${name}: znaleziono ${t.length}`)
  const items = t[0].program_template_items
  if (items.some((i) => i.exercise_id === EX)) { console.log("już jest:", name); continue }
  nowe.push({ template_id: t[0].id, exercise_id: EX, order: Math.max(...items.map((i) => i.order)) + 1, sets: 1, reps: null, duration_seconds: 300,
    notes: "Raz dziennie, najlepiej po ćwiczeniach albo wieczorem. 5 minut spokojnego oddechu nosem, bez wysiłku." })
  console.log("+", name, "→ pozycja", nowe.at(-1).order, "z", items.length + 1)
}
if (!process.argv.includes("--apply")) { console.log("próba"); process.exit(0) }
if (!nowe.length) process.exit(0)
const dodane = ok(await sb.from("program_template_items").insert(nowe).select("id, template_id"))
writeFileSync(PLIK, JSON.stringify(dodane, null, 1)); console.log("✓ dodano", dodane.length)
