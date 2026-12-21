// Część A przeglądu szablonów (docs/audyt/szablony-przeglad.md), zatwierdzona 21.12.2026: dawki i zły film.
// Zmienia tylko szablony, nie programy, które pacjenci już mają.
//   node --env-file=.env.local media-migration/szablony-dawki.mjs [--apply | --rollback]
import { readFileSync, writeFileSync, existsSync } from "node:fs"
import { fileURLToPath } from "node:url"
import pg from "pg"
const backupPath = fileURLToPath(new URL("../../../docs/audyt/szablony-dawki-backup.json", import.meta.url))
const db = new pg.Client({ connectionString: process.env.DATABASE_URL }); await db.connect()
const q = async (s, a) => (await db.query(s, a)).rows
const POLA = ["exercise_id", "sets", "reps", "duration_seconds", "notes"]
const zapisz = (r) => q(`update program_template_items set exercise_id=$1, sets=$2, reps=$3, duration_seconds=$4, notes=$5 where id=$6`, [...POLA.map((p) => r[p]), r.id])
if (process.argv.includes("--rollback")) {
  await q("begin"); const b = JSON.parse(readFileSync(backupPath, "utf8")); for (const r of b) await zapisz(r); await q("commit")
  console.log("przywrócono", b.length); await db.end(); process.exit(0)
}
const mini = (await q("select id from exercises where name like 'Mini Squat%'"))
if (mini.length !== 1) throw new Error("Mini Squat: " + mini.length)
const items = await q(`select i.*, e.name en, t.name tn, p.name prot, f."order" faza from program_template_items i join exercises e on e.id=i.exercise_id join program_templates t on t.id=i.template_id
  left join protocol_phases f on f.template_id=t.id left join rehabilitation_protocols p on p.id=f.protocol_id`)
const s = (sets, reps, duration_seconds = null) => ({ sets, reps, duration_seconds })
const BRAK = [ // dawka taka jak w siostrzanych szablonach z tym samym ćwiczeniem
  [/^Forearm Pronation/, s(3, 15)], [/^Radial Nerve/, s(3, 10)], [/PNF/, s(3, 12)], [/^Step Up/, s(3, 10)], [/^Hip Abduction stojąc/, s(3, 12)],
  [/^Stationary Bike/, s(1, null, 900)], [/^Water walking/, s(1, null, 1200)], [/butelkę z lodem/, s(1, null, 300)], [/^Single-leg Calf Raise/, s(3, 15)],
  [/^Rolowanie stopy/, s(1, null, 300)], [/^Dead Bug z naciskiem/, s(3, 8)], [/^Muscular Cylinder/, s(3, 5, 10)], [/^Passive Correction/, s(1, null, 600)],
  [/^Oddech rotacyjny/, s(3, 5)], [/^Bird-Dog asym/, s(3, 10, 3)], [/^Auto-elongacja w siedzeniu/, s(3, null, 10)],
]
const CZAS = [ // izometria i rozciąganie: sekundy zamiast powtórzeń
  [/butelkę z lodem/, s(1, null, 300)], [/^Side Plank$|^Hollow Body|^Bear Crawl/, s(3, null, 20)], [/^Plank$/, (i) => s(3, null, i.prot ? 20 : 30)],
  [/^Rozciąganie|Stretch|^Single leg Balance|^Stanie na jednej|^Spacer farmera/i, s(3, null, 30)],
]
const zmiana = (i) => {
  if (i.prot?.startsWith("Endoproteza Kolana") && i.en.startsWith("Chair Stand") && i.duration_seconds === 1200) return s(3, 10)
  if (i.prot?.startsWith("Górny") && i.en.startsWith("Wiosłowanie") && i.reps === 30) return { ...s(3, 12), notes: "Broda lekko cofnięta, szyja w osi. Ściągnij łopatki do tyłu i w dół, wracaj powoli." }
  if (i.en.startsWith("Spacer/") && i.sets === 3 && i.duration_seconds === 1800) return s(1, null, 1800)
  if (i.prot?.startsWith("Tendinopatia Achillesa") && i.faza === 3 && i.en.startsWith("Ekscentryczne")) return { notes: i.notes.replace("2× dziennie, 7 dni w tygodniu.", "W tej fazie 1× dziennie, w dni treningowe.") }
  if (i.prot?.startsWith("Koślawe") && i.en.startsWith("Przysiad izometryczny")) return { exercise_id: mini[0].id }
  if (/^(McGill|Ptak-pies)/.test(i.en) && !i.reps && i.duration_seconds === 8) return s(3, 6, 8)
  if (i.en.startsWith("Craniocervical") && !i.reps && i.duration_seconds === 10) return s(1, 10, 10)
  if (!i.reps && !i.duration_seconds) return BRAK.find(([r]) => r.test(i.en))?.[1] ?? (() => { throw new Error("brak dawki: " + i.en) })()
  if (i.reps && !i.duration_seconds) { const c = CZAS.find(([r]) => r.test(i.en))?.[1]; return typeof c === "function" ? c(i) : c }
}
const plan = items.map((i) => ({ i, z: zmiana(i) })).filter((x) => x.z && POLA.some((p) => p in x.z && x.z[p] !== x.i[p]))
for (const { i, z } of plan) console.log(`${i.tn} | ${i.en.slice(0, 45)} | ${i.sets}×${i.reps ?? "-"}×${i.duration_seconds ?? "-"}s → ${"sets" in z ? `${z.sets}×${z.reps ?? "-"}×${z.duration_seconds ?? "-"}s` : "exercise_id" in z ? "Mini Squat" : "notatka"}`)
console.log("razem", plan.length)
if (process.argv.includes("--apply")) {
  if (existsSync(backupPath)) throw new Error("kopia już istnieje")
  writeFileSync(backupPath, JSON.stringify(plan.map(({ i }) => Object.fromEntries(["id", ...POLA].map((p) => [p, i[p]]))), null, 1))
  await q("begin"); for (const { i, z } of plan) await zapisz({ ...i, ...z }); await q("commit"); console.log("✓ zapisano")
}
await db.end()
