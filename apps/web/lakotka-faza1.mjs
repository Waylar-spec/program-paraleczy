// Łąkotka — faza 1: 4 → 7 ćwiczeń (Heel prop, Quad Set zamiast izometrii 20° z Physitracka,
// Patella Mobilization, Ankle Pumps) + kolejność 1–7 bez dubli.
// Zmienia tylko szablon fazy (nowe przypisania); programów już podpiętych pacjentów nie rusza.
// Uruchamiaj z apps/web:  node --env-file=.env.local lakotka-faza1.mjs [--apply | --rollback]
import fs from "fs"
import { createClient } from "@supabase/supabase-js"

const BACKUP = "../../docs/audyt/lakotka-faza1-backup.json"
const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } })
const mode = process.argv.includes("--apply") ? "apply" : process.argv.includes("--rollback") ? "rollback" : "dry"
const ok = (r, w) => { if (r.error) throw new Error(`${w}: ${r.error.message}`); return r }

if (mode === "rollback") {
  const b = JSON.parse(fs.readFileSync(BACKUP, "utf8"))
  ok(await sb.from("program_template_items").delete().eq("template_id", b.templateId), "czyszczenie")
  ok(await sb.from("program_template_items").insert(b.items), "przywrócenie")
  console.log("↩︎ przywrócono", b.items.length, "pozycji"); process.exit(0)
}

const { data: protos } = ok(await sb.from("rehabilitation_protocols").select("id,name").ilike("name", "Łąkotka%"), "protokół")
if (protos.length !== 1) throw new Error(`protokołów: ${protos.length}`)
const { data: phases } = ok(await sb.from("protocol_phases").select("order,template_id").eq("protocol_id", protos[0].id), "fazy")
const templateId = phases.find(p => p.order === 1).template_id
const { data: items } = ok(await sb.from("program_template_items").select("*, exercises(name)").eq("template_id", templateId), "pozycje")

const ex = async name => { const { data } = ok(await sb.from("exercises").select("id").eq("name", name), name); if (data.length !== 1) throw new Error(`${name}: ${data.length}`); return data[0].id }
const keep = name => { const it = items.find(i => i.exercises.name === name); if (!it) throw new Error(`brak w fazie: ${name}`); return it }

// docelowa faza 1, po kolei
const plan = [
  { name: "Heel prop", sets: 3, reps: null, duration_seconds: 300, rest_seconds: 30, notes: "Pięta na zwiniętym ręczniku, kolano wolne w powietrzu — niech grawitacja prostuje kolano. Cel: pełny wyprost (0°). 3× dziennie." },
  { name: "Quad Set (izometria czworogłowego)", sets: 3, reps: 10, duration_seconds: null, rest_seconds: 30, notes: "Dociśnij tył kolana do podłoża, rzepka jedzie w górę. Przytrzymaj 5 s. Kilka razy dziennie." },
  { name: "Patella Mobilization", sets: 2, reps: null, duration_seconds: 60, rest_seconds: 15, notes: "Kolano rozluźnione i wyprostowane. Delikatnie przesuwaj rzepkę góra-dół i na boki, bez bólu. Codziennie." },
  { name: "Heel slides z calf raise", keep: true },
  { name: "Pompowanie stawu skokowego (Ankle Pumps)", sets: 3, reps: 20, duration_seconds: null, rest_seconds: 15, notes: "Na obrzęk — najlepiej w leżeniu z nogą uniesioną. Kilka razy dziennie." },
  { name: "Mostek (Glute Bridge)", keep: true },
  { name: "Wyprost kolana w staniu z gumą", keep: true },
]

const rows = []
for (const [i, p] of plan.entries()) {
  if (p.keep) { const it = keep(p.name); rows.push({ id: it.id, order: i + 1 }) }
  else rows.push({ template_id: templateId, exercise_id: await ex(p.name), order: i + 1, sets: p.sets, reps: p.reps, duration_seconds: p.duration_seconds, rest_seconds: p.rest_seconds, notes: p.notes })
}
const removed = items.filter(i => !plan.some(p => p.keep && p.name === i.exercises.name))
console.log("usuwane:", removed.map(i => i.exercises.name).join(", "))
plan.forEach((p, i) => console.log(`${i + 1}. ${p.name}${p.keep ? "" : " (nowe)"}`))
if (mode === "dry") process.exit(0)
if (fs.existsSync(BACKUP)) throw new Error("kopia już istnieje")

fs.writeFileSync(BACKUP, JSON.stringify({ templateId, items: items.map(({ exercises, ...r }) => r) }, null, 1))
for (const it of removed) ok(await sb.from("program_template_items").delete().eq("id", it.id), "usuwanie")
for (const r of rows) {
  if (r.id) ok(await sb.from("program_template_items").update({ order: r.order }).eq("id", r.id), "kolejność")
  else ok(await sb.from("program_template_items").insert(r), "dodanie")
}
console.log("✓ zastosowano, kopia:", BACKUP)
