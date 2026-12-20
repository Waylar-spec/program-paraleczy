// Zamyka programy po dacie końca, na których pacjent nie ćwiczył od 14 dni.
// Programy po terminie, na których pacjent dalej ćwiczy, zostają aktywne — trafiają na pulpit „Dziś” do decyzji.
// Kopia: docs/audyt/closed-expired-programs.json (lista id do ewentualnego przywrócenia).
import { createRequire } from "module"
import fs from "fs"
const pg = createRequire(import.meta.url)("pg")
const c = new pg.Client({ connectionString: process.env.DATABASE_URL })
await c.connect()
await c.query("begin")
const { rows } = await c.query(`
  update patient_programs p set status = 'completed', updated_at = now()
  where status = 'active'
    and end_date < (now() at time zone 'Europe/Warsaw')::date
    and not exists (select 1 from patient_exercise_logs l where l.program_id = p.id and l.logged_at > now() - interval '14 days')
  returning id`)
fs.writeFileSync("../../docs/audyt/closed-expired-programs.json", JSON.stringify(rows.map((r) => r.id), null, 1))
await c.query("commit")
console.log("zamknięte:", rows.length)
await c.end()
