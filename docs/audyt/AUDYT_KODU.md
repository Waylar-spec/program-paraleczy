# Audyt kodu i danych — Para Leczy

Data: 2026-12-20 · gałąź `feat/audit` (od `origin/migracja-mediow`) · aplikacja `apps/web`.
Baza: produkcyjna, tylko odczyt (wyjątek: 14 indeksów, sekcja 6). Bez danych osobowych — same liczby.

Stan wyjściowy: `tsc` czysto, ESLint 63 błędy / 69 ostrzeżeń, `next build` OK.
Po poprawkach: `tsc` czysto, ESLint 61 / 66, `next build` OK.

Legenda: **[NAPRAWIONE]** = poprawione na tej gałęzi; **[DECYZJA]** = potrzebna decyzja / działanie właściciela.

---

## KRYTYCZNE

### K1. Hasło do produkcyjnej bazy (użytkownik `postgres`) w publicznym repozytorium — [NAPRAWIONE w kodzie] + [DECYZJA: rotacja]
- Pliki: `apps/web/add-protocol-supplements.mjs:12`, `cleanup-exercise-metadata.mjs:22`, `migrate-conversation-archives.mjs:5`, `migrate-fix-physitrack-thumbnails.mjs:5`, `migrate-isometric-exercises.mjs:5`, `migrate-jump-exercises.mjs:5`, `migrate-posture-knee-protocols.mjs:11`, `migrate-protocol-supplements.mjs:5`, `migrate-running-exercises.mjs:5`, `migrate-update-session-configs.mjs:5`.
- Repozytorium na GitHubie jest **publiczne**. Hasło jest identyczne z aktualnym `DATABASE_URL`. Daje pełny dostęp (z pominięciem RLS) do wszystkich danych pacjentów: imiona, kontakty, notatki, czat, odpowiedzi na kwestionariusze, ból.
- Poprawka: skrypty czytają `process.env.DATABASE_URL` (`node --env-file=.env.local <skrypt>`).
- **Do zrobienia natychmiast:** zmienić hasło bazy w Supabase (Settings → Database → Reset password), zaktualizować `DATABASE_URL` lokalnie i na Vercelu. Hasło zostaje w historii gita — sama zmiana plików nie wystarczy. Rozważyć zmianę repo na prywatne i przejrzenie logów dostępu w Supabase. Pozostałe skrypty `*.mjs` czytają klucze z env (brak innych sekretów w śledzonych plikach).

### K2. Otwarta rejestracja kont = każdy może zostać „klinicystą” — [DECYZJA]
- Supabase Auth: `disable_signup: false` (sprawdzone przez publiczne `/auth/v1/settings`). Trigger `handle_new_user` zakłada wiersz w `practitioners` dla każdego nowego konta. Obecnie 1 konto.
- Kto założy konto przez API Supabase (klucz publiczny jest w bundlu), przechodzi każdy test „czy zalogowany”, a wtedy:
  - RLS `rehab_protocols_own` / `protocol_phases_own` / `protocol_phase_content_own` pozwala **edytować i usuwać systemowe protokoły** (`practitioner_id IS NULL`);
  - RLS `ps_all` (`protocol_supplements`) i `pts_all` (`program_template_supplements`) mają `qual = true` — dowolny zalogowany czyta/zmienia/usuwa wszystko;
  - RLS „practitioners manage template content” pozwala usuwać treści z publicznych szablonów;
  - akcje na kliencie serwisowym (bez RLS) sprawdzają tylko logowanie: `updateExercise`/`deleteExercise` (`lib/actions/exercises.ts:113,162` — także ćwiczenia biblioteki systemowej), `updateProtocol`/`deleteProtocol` (`protocols.ts:153,182`), `addExerciseToTemplate`/`removeExerciseFromTemplate`/`updateTemplateItem`/`addSupplementToTemplate` (`templates.ts:156,186,304,331` — dowolny szablon dowolnego klinicysty), `assignTemplateToPatient` (`patient-programs.ts:7` — czyta dowolny szablon).
- Fix: **wyłączyć rejestrację** (Auth → Providers → Email → „Allow new users to sign up” = off; nowych współpracowników zapraszać). Potem: polityki RLS (usunąć `ps_all`, `pts_all`, duplikat `rehab_protocols_own`; zapis do systemowych rekordów tylko dla roli admin) i w akcjach sprawdzać właściciela szablonu/protokołu.

---

## WYSOKIE

### W1. Akcje serwerowe bez logowania — [NAPRAWIONE]
Akcje z `"use server"` importowane w komponentach klienta są publicznymi endpointami (ich id są w bundlu JS — zweryfikowane na buildzie).
- `getUploadUrl` / `getPublicUrl` (`lib/actions/education.ts`) — każdy dostawał podpisany URL do wrzucenia dowolnego pliku do publicznego bucketu `education` (hosting malware/phishingu na domenie Supabase). Teraz: logowanie + lista rozszerzeń.
- `removePatientSupplement` (`supplements.ts`) — usuwanie dowolnej rekomendacji po id bez logowania. Teraz: logowanie + pacjent musi należeć do klinicysty. To samo dla `getPatientSupplements` i `prescribeSupplement`.
- `addSupplementToProtocol` / `removeSupplementFromProtocol` (`protocols.ts`), `removeSupplementFromTemplate` (`templates.ts`) — modyfikacja protokołów/szablonów bez logowania. Teraz wymagają logowania.
- `getExercisesByIds`, `getExerciseTemplateUsage`, `getSupplements` — dane biblioteki bez logowania; teraz wymagają logowania.
- Zweryfikowane lokalnie: wywołanie bez sesji kończy się „Brak autoryzacji”.

### W2. `logExercise` — zapis logów po samym id pacjenta — [CZĘŚCIOWO NAPRAWIONE] + [DECYZJA]
- `lib/actions/patient-portal.ts:57`. Publiczna akcja przyjmuje `patientId`/`programId`/`programItemId` bez kodu. Id pacjenta trafia do przeglądarki pacjenta. Można było wstawiać fałszywe logi (w tym ból) i mieszać programy różnych pacjentów.
- Poprawka: sprawdzamy, że ćwiczenie należy do programu, program do pacjenta, pacjent nie jest w archiwum; zakresy serii/powtórzeń/bólu (0–10).
- Do zrobienia (pliki innych agentów: `PatientProgramView.tsx`): przekazywać `kod` zamiast `patientId` i weryfikować kod w akcji — jak w `patient-chat.ts` / `submitSurveyResponse`.

### W3. Kod dostępu pacjenta: brak limitu prób, wyciek danych przy odgadnięciu — [CZĘŚCIOWO NAPRAWIONE] + [DECYZJA]
- Przestrzeń: 32⁸ ≈ 1,1·10¹² kodów, 390 pacjentów → zgadywanie nieopłacalne przy rozsądnym limicie, ale **limitu nie ma** (ani na `/p/[kod]`, ani na akcjach).
- Formularz `/p` wołał `getPatientByCode` z przeglądarki → odpowiedź zawierała imię, nazwisko, rok urodzenia i UUID. **[NAPRAWIONE]**: nowa akcja `verifyAccessCode` zwraca tylko true/false; `getPatientByCode` nie trafia już do bundla klienta.
- Kod generowany przez `Math.random` (`lib/access-code.ts`). **[NAPRAWIONE]**: `crypto.getRandomValues`.
- Co ujawnia ważny kod: imię, programy z ćwiczeniami, protokoły z opisem faz, kwestionariusze (i możliwość ich wypełnienia), suplementy, **pełna historia czatu** i możliwość pisania jako pacjent. Kod nie wygasa i nie jest rotowany.
- Fix [DECYZJA]: reguła rate-limit w Vercel Firewall dla `/p/*` i żądań z nagłówkiem `Next-Action` (np. 30/min/IP); przycisk „wygeneruj nowy kod” w profilu; opcjonalnie wygaszanie kodu po zakończeniu programu.

### W4. Kod pacjenta w URL — [NAPRAWIONE częściowo]
- `/p/[kod]` trafia do historii przeglądarki, logów i nagłówka Referer. Dodano `Referrer-Policy: strict-origin-when-cross-origin` (do Vimeo/YouTube/Ordo idzie tylko origin) i `X-Robots-Tag: noindex` dla `/p/*`. Długofalowo: wymiana kodu na ciasteczko httpOnly po pierwszym wejściu.

---

## ŚREDNIE

### S1. Brak nagłówków bezpieczeństwa — [NAPRAWIONE]
`next.config.ts`: `X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Strict-Transport-Security` (bez includeSubDomains), `poweredByHeader: false`. **CSP pominięte** — wymaga spisu domen (Vimeo, YouTube, Ordo, Physitrack, cdn.fizjofy.pl, Supabase) i testu w przeglądarce.

### S2. Strefa czasowa: „dziś” i wykresy w UTC — [NAPRAWIONE w akcjach]
- Vercel działa w UTC, `logged_at` to `timestamp without time zone` (UTC). `getTodayLogs` (`patient-portal.ts:154`) brało datę UTC: między 0:00 a 1:00/2:00 wczorajsze ćwiczenia liczyły się jako dzisiejsze. Wykresy 7/30 dni i wykres bólu (`adherence.ts`) grupowały po dacie UTC.
- Poprawka: `src/lib/dates.ts` (Europe/Warsaw, poprawnie przy zmianie czasu — przetestowane), użyte w obu miejscach.
- Pozostało (Niskie): domyślna data startu w modalach (`AssignProgramModal.tsx:64`, `ProgramBuilderPanel.tsx:205`, `AssignProtocolModal.tsx:44`, `AssignProtocolFromLibraryButton.tsx:34`), `endPatientProgram` (`patient-programs.ts:451`), `protocols.ts:310,474,508` — `toISOString()` daje datę UTC. Zamienić na `warsawDate()`. Uwaga dla `lib/analytics/*` (inny agent): używać tego samego helpera.

### S3. Brak indeksów na kluczach obcych — [NAPRAWIONE, 14 indeksów]
Poza PK prawie nie było indeksów. `pg_stat_user_tables`: `program_template_items` 489 tys. seq scanów (340 mln odczytanych wierszy), `patient_programs` 293 tys., `patient_program_items` 38 tys., `patient_exercise_logs` 15 tys. (1 idx scan). Utworzone `concurrently if not exists` (wszystkie `indisvalid`):
`program_template_items(template_id)`, `program_template_items(exercise_id)`, `patient_programs(patient_id)`, `patient_program_items(program_id)`, `patient_exercise_logs(patient_id, program_id, logged_at)`, `patient_exercise_logs(program_item_id)`, `protocol_phases(protocol_id)`, `survey_questions(survey_id)`, `patient_program_content(program_id)`, `patient_program_surveys(program_id)`, `patient_protocols(patient_id)`, `patients(practitioner_id)`, `messages(patient_id, created_at)`, `patient_survey_responses(patient_id)`.
Przenieść do migracji Drizzle (`packages/db`), żeby nowe środowiska je miały.

### S4. Usunięcie ćwiczenia z programu pacjenta nie działa, gdy są logi — [DECYZJA]
`patient_exercise_logs.program_item_id` → FK `NO ACTION`; `removePatientProgramItem` (`patient-programs.ts:341`) kończy się błędem FK dla 856 pozycji z logami. Fix: `ON DELETE SET NULL` (zachowuje historię) albo miękkie usuwanie pozycji. Zmiana schematu — nie wykonana.

### S5. 434 aktywne programy po dacie końca — [DECYZJA]
`status='active'` przy `end_date` w przeszłości (u niezarchiwizowanych pacjentów). Nic ich nie zamyka; pacjent widzi je jako bieżące, kwestionariusze „na koniec” mogą się nie wyzwalać. Fix: pg_cron/zadanie dzienne albo traktowanie `end_date < dziś` jako zakończonego w zapytaniach.

### S6. Miara „adherence” myląca — [DECYZJA]
`adherence.ts:47-48`: % = unikalne pozycje wykonane choć raz w 30 dniach / liczba pozycji. Jedno wykonanie każdego ćwiczenia w miesiącu = 100%. Proponowane: wykonane / oczekiwane (pozycje × dni od startu, max 30).

### S7. Hotlinkowane media Physitrack — [DECYZJA, w toku migracji]
Na żywo: 116 GIF, 56 wideo i 210 miniatur z `media.physitrack.com` (+19 miniatur z S3 Physitracka). Ryzyko licencyjne i dostępności; w próbce 1 miniatura S3 zwróciła 403. Migracja na `cdn.fizjofy.pl` (171 ćwiczeń `staged`) to rozwiązuje — po `apply` sprawdzić, że nic nie wskazuje na physitrack.

### S8. N+1 i ciężkie strony pacjenta — pliki innych agentów (tylko raport)
- `app/p/[kod]/page.tsx:142` — `ProgramCard` woła `getTodayLogs` osobno dla każdego programu; lepiej jedno zapytanie po `patient_id` + `logged_at >= warsawDayStartUtc()`.
- `getPatientByCode` wykonuje się na każdej podstronie i za każdym razem robi UPDATE `last_seen_at` — owinąć w `React.cache` w module bez `"use server"` i aktualizować najwyżej raz na kilka minut.
- `getPatientPrograms` pobiera wszystkie programy z pełnymi ćwiczeniami, także zakończone; strona programu pobiera całość, by znaleźć jeden.
- Miniatury/GIF-y w `page.tsx` i `PatientProgramView.tsx` bez `loading="lazy"`; GIF-y (często kilka MB) ładują się wszystkie od razu na mobile. `WorkoutPlayer.tsx:314` — `preload="auto"`.
- Czat (pacjent i klinicysta) co 5 s pobiera całą historię — dodać `created_at > ostatnia`.

---

## NISKIE

- **L1. Open redirect w `/auth/confirm`** — `next=@obca.pl` → przekierowanie na obcą domenę. **[NAPRAWIONE]** (tylko ścieżki zaczynające się od `/`).
- **L2. `/api/revalidate-exercises`** używa `SUPABASE_SECRET_KEY` jako wspólnego sekretu nagłówka i porównuje go `!==` (nie w stałym czasie). Klucz serwisowy krąży po nagłówkach/skryptach. Fix: osobny `REVALIDATE_SECRET` + `timingSafeEqual` (jak w trasie Ordo).
- **L3. `/api/biblioteka`** — publiczna, bez danych pacjentów (zweryfikowane: tylko nazwy, parametry, flaga wideo). Ujawnia jednak nazwy **prywatnych** ćwiczeń/materiałów/protokołów klinicysty (zapytanie nie filtruje po `is_public`). Do decyzji, czy filtrować. Fazy były nieposortowane — **[NAPRAWIONE]**.
- **L4. Ordo** (`api/integrations/ordo/patient`): autoryzacja OK (Bearer + `timingSafeEqual`, walidacja Zod). Bez `ORDO_SYNC_PRACTITIONER_ID` pacjenci trafiają do najstarszego klinicysty (`ordo-sync.ts:19`) — ustawić zmienną na Vercelu.
- **L5. Filtry PostgREST z interpolacją** — fraza wyszukiwania w `.or()` mogła rozbić filtr (`exercises.ts`, `supplements.ts`). **[NAPRAWIONE]** (usuwanie `,()*%\`). `patients.ts` już czyścił.
- **L6. Layout panelu** (`(dashboard)/layout.tsx:13`) sprawdza `getSession()` (niezweryfikowany JWT z ciasteczka). Dane chronią akcje (`getUser`), ale strażnik UI powinien używać `getUser()`/`getClaims()`. Middleware (`src/middleware.ts`) jest przestarzałą konwencją Next 16 (→ `proxy.ts`) i nie obejmuje `/komunikacja` (brak odświeżania sesji).
- **L7. Uprawnienia roli `anon`**: brak SELECT/INSERT na tabelach (dobrze), ale ma `TRUNCATE`, `TRIGGER`, `REFERENCES` na wszystkich tabelach `public` i `SELECT` na `patient_supplements` (RLS nic nie zwraca). PostgREST nie wystawia TRUNCATE, ale warto `revoke truncate, trigger, references on all tables in schema public from anon, authenticated`.
- **L8. Storage**: buckety `education` i `exercise-media` publiczne, bez limitu rozmiaru i typów MIME (`exercises` ma limity). Dodać limity. Brak polityk `storage.objects` → upload tylko przez klucz serwisowy (dobrze). `uploadExerciseImage` / `api/upload-exercise-image` nie sprawdzają typu pliku (rozszerzenie z nazwy).
- **L9. Ulubione ćwiczenia** — `is_favorite` to kolumna globalna na `exercises`; `toggleFavorite` filtruje po `practitioner_id`, więc ćwiczeń systemowych nie da się oznaczyć. Przy wielu klinicystach potrzebna tabela `exercise_favorites`.
- **L10. Logi**: `deletePatientProgram` usuwa logi/odpowiedzi klientem serwisowym bez sprawdzania błędów; przy błędzie częściowe usunięcie. Brak transakcji (RPC).

---

## Jakość danych (agregaty)

| Sprawdzenie | Wynik |
|---|---|
| Pacjenci bez kodu / z kodem ≠ 8 znaków | 0 |
| Aktywni pacjenci bez e-maila i telefonu | 12 (nie da się wysłać linku) |
| Pozycje programów/szablonów bez ćwiczenia | 0 / 0 |
| Aktywne programy bez ćwiczeń i ankiet | 0 |
| Szablony bez ćwiczeń | 1 |
| Logi niespójne (program≠pacjent, pozycja≠program) | 0 / 0 |
| Pozycje pacjentów wskazujące na ćwiczenia `staged` | 0 |
| Aktywne programy po dacie końca | 434 (S5) |
| Duplikaty nazw ćwiczeń | 1 („Intrinsic Foot Strengthening (theraband palce)” ×2) |
| Grupy ćwiczeń z tym samym plikiem GIF/wideo | 15 |

**Linki do mediów** (próbka 100 żądań HEAD, priorytet: ćwiczenia przypisane pacjentom): 99 OK, 1× 403 — miniatura z `s3.eu-central-1.amazonaws.com/media.physitrack.com` (takich miniatur jest 19; sprawdzić wszystkie).

**Złe media — ćwiczenie pokazuje GIF innego ćwiczenia** (nazwa pliku vs nazwa ćwiczenia; * = przypisane pacjentowi):
- * Posterior Pelvic Tilt (PPT) — nauka → `Mostek__Glute_Bridge_`
- Wrist Flexion izometryczna, Eccentric Wrist Flexion (golfista), Eccentric Wrist Extension (Tyler Twist), Forearm Pronation/Supination → `Wewnetrzna_rotacja__IR__z_guma` (rotacja barku)
- Wrist Extension izometryczna → `Zewnetrzna_rotacja__ER__z_guma`
- Wrist Extension Stretch, Wrist Flexion Stretch → `Rozciaganie_lydki_stojac` (łydka)
- Radial Nerve Mobilization (×3 warianty), Ulnar Nerve Slider, Femoral Nerve Slider → `SLR_Neurodynamic_Mobilization__rwa_kulszowa_`
- Elbow Flexion/Extension ROM (×2) → `Cwiczenie__W___aktywacja_srodkowego_trapeza_`
- Finger Extension z gumką → `Towel_Scrunching__palce_` (stopa)
- Hamstring Curl w leżeniu → `Heel_Slide__slizg_piety_`
- Short Arc Quad (SAQ) → `Terminal_Knee_Extension__TKE__z_guma`
- Psoas Release na wałku → `Foam_Roller___mobilizacja_piersiowa`
- Muscular Cylinder (×2) → `Plank__przodem_`; Passive Correction w leżeniu na boku → `Side_Plank`
- Water walking / pływanie → `Stanie_na_jednej_nodze`; Asymetryczne rozciąganie (strona wklęsła) → `Pochylenie_boczne_szyji`
- Copenhagen Plank → `Side_Plank`; Scapular Stabilization (łokieć) → `Ustawienie_lopatki`; Chair Stand → `Squat__pelny_` (bliskie, do oceny)

Część z nich zastąpi migracja Fizjofy — po `apply` powtórzyć to sprawdzenie.

---

## Zależności
- `pnpm audit --prod`: 1 umiarkowana (`semver` ReDoS), 1 niska (`@babel/core`) — obie przez `next > styled-jsx`, czas budowania; brak ryzyka w runtime.
- Pełny `pnpm audit`: 25 (1 krytyczna `cross-spawn` — tylko Windows, 14 wysokich: `brace-expansion`, `js-yaml`, `nanoid`, `postcss`, `source-map-js`) — wyłącznie narzędzia dev/build (eslint, shadcn CLI). Do rozwiązania przez `pnpm update` / `overrides` przy okazji.
- `next@16.5.1`, `@supabase/supabase-js@^2.120`, `@supabase/ssr@^0.12` — aktualne linie.

---

## Commity na `feat/audit`
1. Skrypty: hasło do bazy z `.env.local` (K1)
2. Akcje serwerowe: logowanie i własność pacjenta (W1, L5)
3. Panel pacjenta: „dziś” wg czasu polskiego, walidacja `logExercise` (S2, W2)
4. Wykresy współpracy wg czasu polskiego (S2)
5. Kod dostępu losowany kryptograficznie (W3)
6. `auth/confirm`: tylko ścieżki wewnętrzne (L1)
7. Nagłówki bezpieczeństwa (S1, W4)
8. `api/biblioteka`: kolejność faz (L3)
9. Logowanie pacjenta: `verifyAccessCode` bez danych osobowych (W3)
