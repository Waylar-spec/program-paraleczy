-- Informacja zwrotna pacjenta po sesji (2026-12-19). Tylko dodaje tabele — można uruchamiać wielokrotnie.
--
-- 1) patient_session_feedback — jedna ocena sesji na pacjenta, program i dzień (ponowne wysłanie nadpisuje):
--    difficulty 1–5 (1 Za łatwo · 2 Łatwo · 3 W sam raz · 4 Ciężko · 5 Za ciężko),
--    feeling po treningu względem stanu sprzed (worse / same / better), komentarz do fizjoterapeuty.
-- 2) patient_exercise_feedback — flagi pojedynczych ćwiczeń:
--    too_hard (za trudne) · painful (bolesne) · too_easy (za łatwe) · unclear (nie rozumiem), z notatką.
--
-- Zapis idzie wyłącznie przez klienta serwisowego w akcjach serwerowych (pacjent nie ma konta,
-- identyfikuje go kod dostępu). RLS jest włączony; klinicysta może tylko CZYTAĆ wiersze swoich pacjentów.

CREATE TABLE IF NOT EXISTS patient_session_feedback (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id    uuid NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  program_id    uuid NOT NULL REFERENCES patient_programs(id) ON DELETE CASCADE,
  session_date  date NOT NULL DEFAULT ((now() AT TIME ZONE 'Europe/Warsaw')::date),
  difficulty    smallint NOT NULL CHECK (difficulty BETWEEN 1 AND 5),
  feeling       text CHECK (feeling IN ('worse', 'same', 'better')),
  comment       text CHECK (comment IS NULL OR char_length(comment) <= 1000),
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT patient_session_feedback_one_per_day UNIQUE (patient_id, program_id, session_date)
);

CREATE INDEX IF NOT EXISTS patient_session_feedback_patient_idx
  ON patient_session_feedback (patient_id, session_date DESC);

CREATE TABLE IF NOT EXISTS patient_exercise_feedback (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id       uuid NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  program_id       uuid NOT NULL REFERENCES patient_programs(id) ON DELETE CASCADE,
  -- Pozycja programu może zniknąć przy edycji programu; historia zostaje przy ćwiczeniu.
  program_item_id  uuid REFERENCES patient_program_items(id) ON DELETE SET NULL,
  exercise_id      uuid REFERENCES exercises(id) ON DELETE SET NULL,
  flag             text NOT NULL CHECK (flag IN ('too_hard', 'painful', 'too_easy', 'unclear')),
  note             text CHECK (note IS NULL OR char_length(note) <= 500),
  session_date     date NOT NULL DEFAULT ((now() AT TIME ZONE 'Europe/Warsaw')::date),
  created_at       timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT patient_exercise_feedback_one_flag_per_day UNIQUE (patient_id, program_item_id, flag, session_date)
);

CREATE INDEX IF NOT EXISTS patient_exercise_feedback_patient_idx
  ON patient_exercise_feedback (patient_id, session_date DESC);

ALTER TABLE patient_session_feedback ENABLE ROW LEVEL SECURITY;
ALTER TABLE patient_exercise_feedback ENABLE ROW LEVEL SECURITY;

GRANT ALL ON patient_session_feedback TO service_role;
GRANT ALL ON patient_exercise_feedback TO service_role;
GRANT SELECT ON patient_session_feedback TO authenticated;
GRANT SELECT ON patient_exercise_feedback TO authenticated;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'patient_session_feedback' AND policyname = 'patient_session_feedback_read_own') THEN
    CREATE POLICY "patient_session_feedback_read_own" ON patient_session_feedback
      FOR SELECT TO authenticated
      USING (EXISTS (SELECT 1 FROM patients p WHERE p.id = patient_id AND p.practitioner_id = auth.uid()));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'patient_exercise_feedback' AND policyname = 'patient_exercise_feedback_read_own') THEN
    CREATE POLICY "patient_exercise_feedback_read_own" ON patient_exercise_feedback
      FOR SELECT TO authenticated
      USING (EXISTS (SELECT 1 FROM patients p WHERE p.id = patient_id AND p.practitioner_id = auth.uid()));
  END IF;
END $$;
