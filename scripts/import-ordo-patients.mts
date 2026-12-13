/**
 * Jednorazowy import pacjentów z kalendarza Ordo do Programu.
 *
 *   node scripts/import-ordo-patients.mts            → raport na sucho (nic nie zapisuje)
 *   node scripts/import-ordo-patients.mts --apply    → zapis przez endpoint synchronizacji
 *
 * Kogo bierze:
 *   • pacjentów Ordo z wizytą (nieodwołaną) w ostatnich IMPORT_MONTHS miesiącach lub w przyszłości
 *     → dopasowuje do istniejącego pacjenta Programu albo zakłada nowego
 *   • pacjentów ze starszymi wizytami → TYLKO dopina do już istniejących (uzupełnia telefon),
 *     nowych z nich nie zakłada
 *
 * Bazy: Ordo czytane w transakcji READ ONLY. Program czytany READ ONLY; zapis (--apply) idzie
 * wyłącznie przez POST /api/integrations/ordo/patient — te same reguły co przy codziennej
 * synchronizacji (apps/web/src/lib/ordo-match.ts). Niczego nie usuwa.
 *
 * Wymaga (zmienne środowiskowe przy --apply): PROGRAM_SYNC_URL, ORDO_SYNC_SECRET.
 * Wymaga Node 22.18+ (natywne uruchamianie TypeScriptu).
 */
import fs from "node:fs"
import path from "node:path"
import { createRequire } from "node:module"
import { fileURLToPath } from "node:url"
import { findMatch, normEmail, normName, normPhone, type ProgramPatient } from "../apps/web/src/lib/ordo-match.ts"

const IMPORT_MONTHS = 6
const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const ORDO_ENV = path.join(ROOT, "..", "Ordo", ".env")
const PROGRAM_ENV = path.join(ROOT, "apps", "web", ".env.local")
const require = createRequire(path.join(ROOT, "apps", "web", "package.json"))
const { Client } = require("pg")

const APPLY = process.argv.includes("--apply")

function envVar(file: string, key: string) {
  const line = fs.readFileSync(file, "utf8").split("\n").find((l) => l.startsWith(key + "="))
  if (!line) throw new Error(`Brak ${key} w ${file}`)
  return line.slice(key.length + 1).trim().replace(/^["']|["']$/g, "")
}

async function readOnly<T>(url: string, fn: (c: InstanceType<typeof Client>) => Promise<T>): Promise<T> {
  const c = new Client({ connectionString: url })
  await c.connect()
  try {
    await c.query("BEGIN TRANSACTION READ ONLY")
    const r = await fn(c)
    await c.query("ROLLBACK")
    return r
  } finally {
    await c.end()
  }
}

type OrdoRow = { id: string; name: string; email: string | null; phone: string | null; last_visit: Date; recent: boolean }

const ordo: OrdoRow[] = await readOnly(envVar(ORDO_ENV, "DATABASE_URL"), async (c) =>
  (
    await c.query(
      `SELECT p.id, p.name, p.email, p.phone,
              MAX(a."startTime") AS last_visit,
              MAX(a."startTime") >= now() - ($1 || ' months')::interval AS recent
       FROM "Patient" p JOIN "Appointment" a ON a."patientId" = p.id AND a.status <> 'CANCELLED'
       GROUP BY p.id
       ORDER BY MAX(a."startTime") DESC`,
      [String(IMPORT_MONTHS)]
    )
  ).rows
)

const program: ProgramPatient[] = await readOnly(envVar(PROGRAM_ENV, "DATABASE_URL"), async (c) => {
  const cols = (await c.query(`SELECT column_name FROM information_schema.columns WHERE table_schema='public' AND table_name='patients'`)).rows.map((r: { column_name: string }) => r.column_name)
  const migrated = cols.includes("ordo_patient_id") && cols.includes("last_visit_at")
  if (!migrated) {
    if (APPLY) throw new Error("Brak kolumn ordo_patient_id / last_visit_at — najpierw uruchom supabase_ordo_sync.sql")
    console.warn("(kolumny synchronizacji jeszcze nie istnieją — raport liczy, jakby nic nie było powiązane)")
  }
  const extra = migrated ? "ordo_patient_id, last_visit_at" : "NULL AS ordo_patient_id, NULL AS last_visit_at"
  return (await c.query(`SELECT id, first_name, last_name, email, phone, archived_at, ${extra} FROM patients`)).rows
})

// Symulacja w pamięci, w kolejności od najnowszej wizyty — tak samo jak zrobi to zapis
const sim = program.map((p) => ({ ...p }))
type Row = { action: string; reason: string; ordo: OrdoRow; target?: ProgramPatient; fillPhone?: boolean }
const rows: Row[] = []

for (const o of ordo) {
  const input = { ordoPatientId: o.id, name: o.name, email: o.email, phone: o.phone, visitAt: new Date(o.last_visit).toISOString() }
  const m = findMatch(sim, input)
  if (m) {
    const reason =
      m.ordo_patient_id === o.id ? "już powiązany"
      : (normPhone(m.phone) && normPhone(m.phone) === normPhone(o.phone)) || (normEmail(m.email) && normEmail(m.email) === normEmail(o.email))
        ? "telefon/e-mail + nazwisko"
        : "tylko imię i nazwisko"
    const fillPhone = !m.phone && Boolean(o.phone)
    rows.push({ action: m.ordo_patient_id && m.ordo_patient_id !== o.id ? "duplikat w Ordo → ten sam pacjent" : "połącz", reason, ordo: o, target: { ...m }, fillPhone })
    if (!m.ordo_patient_id) m.ordo_patient_id = o.id
    if (fillPhone) m.phone = o.phone
    if (!m.email && normEmail(o.email)) m.email = normEmail(o.email)
  } else if (o.recent) {
    rows.push({ action: "nowy", reason: `wizyta w ost. ${IMPORT_MONTHS} mies.`, ordo: o })
    const [first, ...rest] = o.name.trim().split(/\s+/)
    sim.push({ id: `new-${o.id}`, first_name: first, last_name: rest.join(" "), email: normEmail(o.email), phone: o.phone, ordo_patient_id: o.id, archived_at: null, last_visit_at: null })
  } else {
    rows.push({ action: "pomiń", reason: `ostatnia wizyta ponad ${IMPORT_MONTHS} mies. temu`, ordo: o })
  }
}

const count = (a: string) => rows.filter((r) => r.action === a).length
const linkedNames = rows.filter((r) => r.target && normName(`${r.target.first_name} ${r.target.last_name}`) !== normName(r.ordo.name) && normName(`${r.target.last_name} ${r.target.first_name}`) !== normName(r.ordo.name))

const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`
const csvPath = path.join(process.env.REPORT_DIR ?? ROOT, "raport-importu-ordo.csv")
fs.writeFileSync(
  csvPath,
  "﻿" +
    [
      ["akcja", "powód", "Ordo: pacjent", "Ordo: telefon", "Ordo: e-mail", "Ordo: ostatnia wizyta", "Program: pacjent", "Program: telefon", "uzupełni telefon"].join(";"),
      ...rows
        .sort((a, b) => a.action.localeCompare(b.action, "pl") || a.ordo.name.localeCompare(b.ordo.name, "pl"))
        .map((r) =>
          [r.action, r.reason, r.ordo.name, r.ordo.phone, r.ordo.email, new Date(r.ordo.last_visit).toISOString().slice(0, 10),
            r.target ? `${r.target.first_name} ${r.target.last_name}` : "", r.target?.phone, r.fillPhone ? "TAK" : ""].map(esc).join(";")
        ),
    ].join("\n")
)

console.log({
  pacjenciOrdoZWizyta: ordo.length,
  zWizytaWOstatnich6Mies: ordo.filter((o) => o.recent).length,
  polacz: count("połącz"),
  duplikatyOrdoNaTegoSamegoPacjenta: count("duplikat w Ordo → ten sam pacjent"),
  nowi: count("nowy"),
  pominieci: count("pomiń"),
  uzupelniTelefon: rows.filter((r) => r.fillPhone).length,
  polaczeniTylkoPoNazwisku: rows.filter((r) => r.reason === "tylko imię i nazwisko").length,
  polaczeniMimoInnegoZapisuNazwiska: linkedNames.length,
  pacjentowProgramuPoImporcie: sim.length,
  raport: csvPath,
})

if (!APPLY) {
  console.log("\nTo był raport na sucho — nic nie zapisano. Zapis: --apply")
  process.exit(0)
}

const url = process.env.PROGRAM_SYNC_URL
const secret = process.env.ORDO_SYNC_SECRET
if (!url || !secret) throw new Error("Ustaw PROGRAM_SYNC_URL i ORDO_SYNC_SECRET")

const results: Record<string, number> = {}
let failed = 0
for (const r of rows) {
  if (r.action === "pomiń") continue
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${secret}` },
    body: JSON.stringify({ ordoPatientId: r.ordo.id, name: r.ordo.name, email: r.ordo.email, phone: r.ordo.phone, visitAt: new Date(r.ordo.last_visit).toISOString() }),
  })
  if (!res.ok) {
    failed++
    console.error("BŁĄD", res.status, r.ordo.name, (await res.text()).slice(0, 120))
    continue
  }
  const { action } = (await res.json()) as { action: string }
  results[action] = (results[action] ?? 0) + 1
}
console.log("\nZapisano:", results, failed ? `| błędy: ${failed}` : "| bez błędów")
