-- Edycja i usuwanie wiadomości w czacie (2026-12-13). Tylko dodaje kolumny.
-- Usunięcie jest „miękkie”: treść jest czyszczona, a w czacie zostaje „Wiadomość usunięta”,
-- żeby obie strony widziały to samo (Realtime dostaje UPDATE, nie DELETE).
ALTER TABLE messages ADD COLUMN IF NOT EXISTS edited_at timestamptz;
ALTER TABLE messages ADD COLUMN IF NOT EXISTS deleted_at timestamptz;
