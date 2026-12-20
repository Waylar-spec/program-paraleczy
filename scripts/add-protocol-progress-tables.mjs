// Postęp pacjenta w protokołach wielofazowych: notatki klinicysty per faza
// oraz historia zmian faz (rzeczywiste daty wejścia w fazę).
// Zmiany wyłącznie addytywne — można uruchamiać wielokrotnie.
//
// Run from apps/web:
// node --env-file=.env.local ../../scripts/add-protocol-progress-tables.mjs

import { createRequire } from "module"
import { fileURLToPath } from "url"
import path from "path"

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const webDir = path.resolve(__dirname, "../apps/web")
const require = createRequire(path.join(webDir, "package.json"))
const pg = require("pg")

const DATABASE_URL = process.env.DATABASE_URL
if (!DATABASE_URL) {
  console.error("DATABASE_URL not set")
  process.exit(1)
}

const client = new pg.Client({ connectionString: DATABASE_URL })
await client.connect()

const sql = `
-- Notatki klinicysty do konkretnej fazy protokołu konkretnego pacjenta
CREATE TABLE IF NOT EXISTS patient_protocol_phase_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_protocol_id uuid NOT NULL REFERENCES patient_protocols(id) ON DELETE CASCADE,
  phase_id uuid NOT NULL REFERENCES protocol_phases(id) ON DELETE CASCADE,
  practitioner_id uuid NOT NULL REFERENCES practitioners(id),
  content text NOT NULL CHECK (char_length(content) BETWEEN 1 AND 5000),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS patient_protocol_phase_notes_pp_idx
  ON patient_protocol_phase_notes (patient_protocol_id, phase_id);

ALTER TABLE patient_protocol_phase_notes ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "patient_protocol_phase_notes_own" ON patient_protocol_phase_notes;
CREATE POLICY "patient_protocol_phase_notes_own" ON patient_protocol_phase_notes
  FOR ALL USING (practitioner_id = auth.uid()) WITH CHECK (practitioner_id = auth.uid());

-- Historia zmian faz: kiedy pacjent wszedł w daną fazę (przypisanie, następna faza,
-- ręczne przesunięcie, zakończenie). Wcześniejsze przejścia odtwarzamy z patient_programs.
CREATE TABLE IF NOT EXISTS patient_protocol_phase_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_protocol_id uuid NOT NULL REFERENCES patient_protocols(id) ON DELETE CASCADE,
  phase_id uuid REFERENCES protocol_phases(id) ON DELETE SET NULL,
  from_phase_id uuid REFERENCES protocol_phases(id) ON DELETE SET NULL,
  event_type text NOT NULL CHECK (event_type IN ('assigned', 'advanced', 'moved', 'completed')),
  practitioner_id uuid REFERENCES practitioners(id),
  occurred_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS patient_protocol_phase_events_pp_idx
  ON patient_protocol_phase_events (patient_protocol_id, occurred_at);

ALTER TABLE patient_protocol_phase_events ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "patient_protocol_phase_events_own" ON patient_protocol_phase_events;
CREATE POLICY "patient_protocol_phase_events_own" ON patient_protocol_phase_events
  FOR ALL USING (practitioner_id = auth.uid()) WITH CHECK (practitioner_id = auth.uid());

GRANT ALL ON patient_protocol_phase_notes TO authenticated, service_role;
GRANT ALL ON patient_protocol_phase_events TO authenticated, service_role;
`

try {
  await client.query(sql)
  console.log("OK: patient_protocol_phase_notes + patient_protocol_phase_events")
} catch (e) {
  console.error("Błąd migracji:", e.message)
  process.exitCode = 1
} finally {
  await client.end()
}
