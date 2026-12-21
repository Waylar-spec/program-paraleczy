// Części B i D przeglądu szablonów (docs/audyt/szablony-przeglad.md), zatwierdzone 22.12.2026.
// B: 12 zmian doboru w szablonach. D: ukrycie 21 starych szablonów (bez kasowania).
// Do tego jeden program pacjenta: spacer 3 × 30 min → 1 × 30 min.
//   node --env-file=.env.local media-migration/szablony-dobor.mjs [--apply | --rollback]
import { readFileSync, writeFileSync, existsSync } from "node:fs"
import { fileURLToPath } from "node:url"
import pg from "pg"
const backupPath = fileURLToPath(new URL("../../../docs/audyt/szablony-dobor-backup.json", import.meta.url))
const db = new pg.Client({ connectionString: process.env.DATABASE_URL }); await db.connect()
const q = async (s, a) => (await db.query(s, a)).rows
const POLA = ["template_id", "exercise_id", "order", "sets", "reps", "duration_seconds", "rest_seconds", "notes"]
const zapisz = (r) => q(`update program_template_items set ${POLA.map((p, i) => `"${p}"=$${i + 1}`).join(",")} where id=$${POLA.length + 1}`, [...POLA.map((p) => r[p]), r.id])
if (process.argv.includes("--rollback")) {
  const b = JSON.parse(readFileSync(backupPath, "utf8")); await q("begin")
  await q("delete from program_template_items where id = any($1)", [b.dodane])
  for (const r of b.items) await zapisz(r)
  for (const t of b.templates) await q("update program_templates set sessions_per_week=$1, is_public=$2, practitioner_id=$3 where id=$4", [t.sessions_per_week, t.is_public, t.practitioner_id, t.id])
  for (const p of b.pacjent) await q("update patient_program_items set sets=$1 where id=$2", [p.sets, p.id])
  await q("commit"); console.log("przywrócono"); await db.end(); process.exit(0)
}
const jeden = (r, co) => { if (r.length !== 1) throw new Error(`${co}: ${r.length}`); return r[0] }
const ex = async (n) => jeden(await q("select id from exercises where name=$1", [n]), n).id
const poz = async (tpl, n) => jeden(await q("select i.* from program_template_items i join exercises e on e.id=i.exercise_id where i.template_id=$1 and e.name like $2", [tpl, n + "%"]), n)
const POL = "Od drugiej połowy fazy (gdy pozostałe ćwiczenia są łatwe)."
const T = { deq1: "09fd4682-6681-4059-af22-d60a21293cae", deq2: "e6974d63-ce79-492e-8f26-76defefe156c", fai: "f3d10d15-842c-43e9-ab97-630425594f46", rwa1: "85212c62-7b0c-40b0-a77c-a551ded65288", rwa2: "9dcf39db-8c5c-4956-9cf9-0829113e938e", roz: "2ae3fd03-846b-43c7-8a23-7d1ff53f07f3", nlbp: "ae8b860e-52c9-432f-b7a9-44a2d9fde957", gon: "0965372d-abfa-4402-a065-51b64882202e", kos: "04ff9787-1ad0-4bae-b619-fefc15f409b9", dis: "80a16c22-950e-4963-89b1-9e78dcabcf31", tep: "f393c7af-21fa-4c95-ad98-2ac115825dd5", tka: "bea5bf85-475a-429a-9cb1-95a98564be85", ach: "7281d054-d9ce-4bea-b649-8908ea57d9a9" }
const d = (sets, reps, duration_seconds, notes) => ({ sets, reps, duration_seconds, notes })
const balans = await ex("Single leg Balance")
const fink = await poz(T.deq1, "Rozciąganie ścięgien kciuka"), hinge = await poz(T.tep, "HBC RDL")
const zmiany = [
  [fink, { template_id: T.deq2, order: 6, notes: `Dopiero gdy ból wyraźnie spadnie. ${fink.notes}` }],
  [await poz(T.fai, "Rozciąganie przywodzicieli"), { exercise_id: await ex("Izometria przywodzicieli z piłką (leżenie)"), ...d(5, null, 20, "Ściskaj piłkę kolanami mniej więcej na połowę siły. Ból najwyżej lekki. Codziennie.") }],
  [await poz(T.rwa1, "Up dog"), { notes: "Dobry znak: ból cofa się z nogi w stronę pleców. Jeśli schodzi niżej w nogę — przerwij i napisz do mnie." }],
  [await poz(T.rwa2, "Sciatic Nerve Tensioner"), { notes: "Od drugiej połowy fazy, gdy ślizg nerwu (slider) nie prowokuje już objawów." }],
  [await poz(T.roz, "Heel slides"), { exercise_id: await ex("Plank dużego palucha"), ...d(3, null, 20, POL) }],
  [await poz(T.gon, "Przysiad przedni"), { exercise_id: balans, ...d(3, null, 30, `${POL} Stań przy blacie lub ścianie i przytrzymaj się, gdy trzeba.`) }],
  [await poz(T.kos, "Chód bokiem"), { exercise_id: await ex("Martwy ciąg jednonóż"), ...d(3, 10, null, "10 powtórzeń na każdą nogę. Kolano nad środkiem stopy, miednica równo. Ręka może dotykać ściany.") }],
  [await poz(T.kos, "Step Up"), { exercise_id: await ex("Wykrok z gumą na kolanie"), ...d(3, 10, null, "10 powtórzeń na każdą nogę. Nie pozwól, żeby guma ściągnęła kolano do środka.") }],
  [await poz(T.dis, "Rotacje kolan"), { exercise_id: await ex("Napięcia pośladków w leżeniu"), ...d(3, 10, 5, "Codziennie. Napnij pośladki, przytrzymaj 5 sekund, rozluźnij. Przez pierwsze 4 tygodnie bez skręcania tułowia.") }],
  [hinge, { notes: `${hinge.notes} Biodro nie więcej niż 90° zgięcia, dopóki operator nie zniesie ograniczeń.` }],
  [await poz(T.tka, "Quad Set"), { exercise_id: balans, order: 9, ...d(3, null, 20, `${POL} Stań przy blacie i trzymaj się, dopóki nie poczujesz się pewnie.`) }],
]
const spacer = await ex("Spacer/Aktywność aerobowa")
const UKRYJ = ["Ostroga piętowa — stan ostry/subostry (0-6 tyg.)", "Ostroga piętowa — wzmacnianie (6+ tyg.)", "Ostroga piętowa / Zapalenie rozcięgna", "Stożek rotatorów — Faza 1 (izometria, stan ostry)", "Stożek rotatorów — Faza 2 (wzmacnianie ekscentryczne)", "Stożek rotatorów — Faza 3 (powrót do funkcji)", "Stożek rotatorów — rehabilitacja", "Hiperlordoza — korekta postawy (Faza 1)", "Hiperlordoza — wzmacnianie i stabilizacja (Faza 2)", "Hiperlordoza lędźwiowa — korekcja", "Gonarthroza — program zachowawczy", "Gonarthroza — rehabilitacja kolana", "Epicondylitis boczna — program ekscentryczny (4-12 tyg.)", "Epicondylitis boczna — tenis (stan ostry/izometria)", "Epicondylitis przyśrodkowa — golfista", "Ból łokcia — tenisiści i golfiści", "Skolioza — ćwiczenia korekcyjne (Schroth)", "Skolioza łagodna (Cobb <25°) — program domowy", "Skolioza umiarkowana (Cobb 25-45°) — Schroth-based", "Rehabilitacja po urazie łąkotki", "Cieśnia — F1: Odciążenie i mobilizacja"]
const ukryte = await q(`select id, name, sessions_per_week, is_public, practitioner_id from program_templates t where name = any($1) and not exists (select 1 from protocol_phases f where f.template_id=t.id)
  and not exists (select 1 from patient_programs pp where pp.template_id=t.id and pp.status='active')`, [UKRYJ])
if (ukryte.length !== 21) throw new Error("do ukrycia: " + ukryte.length)
const achilles = jeden(await q("select id, sessions_per_week, is_public, practitioner_id from program_templates where id=$1", [T.ach]), "achilles")
const pacjent = await q(`select pi.id, pi.sets from patient_program_items pi join patient_programs pp on pp.id=pi.program_id join exercises e on e.id=pi.exercise_id where pp.status='active' and e.name like 'Spacer%' and pi.sets=3 and pi.duration_seconds=1800`)
console.log("zmiany", zmiany.length, "+ spacer NLBP + Achilles 3×/tydz | ukryte", ukryte.length, "| pacjent", pacjent.length)
if (process.argv.includes("--apply")) {
  if (existsSync(backupPath)) throw new Error("kopia już istnieje")
  await q("begin")
  for (const [i, z] of zmiany) await zapisz({ ...i, ...z })
  const nowy = await q(`insert into program_template_items (template_id, exercise_id, "order", sets, duration_seconds, notes) values ($1,$2,6,1,600,$3) returning id`, [T.nlbp, spacer, "Codziennie, spokojnym tempem. Jeśli 10 minut to za dużo, podziel na dwa krótsze spacery."])
  await q("update program_templates set sessions_per_week=3 where id=$1", [T.ach])
  await q("update program_templates set is_public=false, practitioner_id=null where id = any($1)", [ukryte.map((t) => t.id)])
  await q("update patient_program_items set sets=1 where id = any($1)", [pacjent.map((p) => p.id)])
  writeFileSync(backupPath, JSON.stringify({ items: zmiany.map(([i]) => i), dodane: nowy.map((r) => r.id), templates: [achilles, ...ukryte], pacjent }, null, 1))
  await q("commit"); console.log("✓ zapisano")
}
await db.end()
