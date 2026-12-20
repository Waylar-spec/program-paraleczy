-- Częstotliwość ćwiczeń: ile dni w tygodniu pacjent ma ćwiczyć (null = codziennie).
-- Addytywne, można uruchamiać wielokrotnie.
alter table patient_programs add column if not exists sessions_per_week smallint;
alter table program_templates add column if not exists sessions_per_week smallint;
do $$ begin
  alter table patient_programs add constraint patient_programs_sessions_per_week_chk check (sessions_per_week between 1 and 7);
exception when duplicate_object then null; end $$;
do $$ begin
  alter table program_templates add constraint program_templates_sessions_per_week_chk check (sessions_per_week between 1 and 7);
exception when duplicate_object then null; end $$;
