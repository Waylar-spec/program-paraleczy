-- Synchronizacja pacjentów z kalendarza Ordo (2026-12-13).
-- Tylko dodaje kolumny — niczego nie usuwa ani nie zmienia w istniejących danych.

-- Powiązanie z pacjentem w Ordo (Patient.id, cuid). Unikalne: jeden rekord Ordo = jeden pacjent tutaj.
ALTER TABLE patients ADD COLUMN IF NOT EXISTS ordo_patient_id text UNIQUE;

-- Termin ostatniej (lub najbliższej) wizyty w kalendarzu — podstawa filtra „nieaktywni”.
ALTER TABLE patients ADD COLUMN IF NOT EXISTS last_visit_at timestamptz;
