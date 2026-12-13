# Audyt ćwiczeń — program ↔ Fizjofy ↔ Physitrack

Stan na 13.12.2026. Pliki obok:
- `audyt_program.csv` — wszystkie ćwiczenia programu (bez oddechowych/biegowych),
  posortowane wg liczby **aktywnych** przypisań pacjentom, z oceną i akcją.
- `audyt_fizjofy.csv` — 224 ćwiczenia Fizjofy: czy jest pętla/cue/poster na CDN
  i czy już są w programie, czy to NOWE do dodania.

## Liczby

| Źródło mediów w programie | Ćwiczeń | Aktywnych przypisań |
|---|---|---|
| Physitrack | 253 | **2107** |
| Vimeo (Twoje) | 15 | 57 |
| YouTube | 8 | 25 |
| Własne (Supabase) | 9 | 74 |

Fizjofy na CDN: **188 pętli, 220 cue, 188 posterów** (z 224 ćwiczeń).

| Dopasowanie do Fizjofy | Ćwiczeń | Aktywnych przypisań |
|---|---|---|
| TO SAMO — można podmienić od razu | 21 | 238 |
| WARIANT — Twoja decyzja | 30 | **966** |
| Fizjofy nie ma w programie (NOWE) | 183 | — (151 z pętlą) |

Najważniejsze WARIANTY (bo dużo pacjentów): oddech przeponowy (134), PPT (70 + nauka),
mobilizacja piersiowa (85), kot-krowa (100), bird-dog (52), child pose (62),
doorway stretch (39), short foot (27). Jeśli te uznasz za „to samo", podmiana
obejmie ~1200 przypisań, czyli ponad połowę tego, co pacjenci dziś ćwiczą.

Top Physitrack bez odpowiednika w Fizjofy (do nagrania w pierwszej kolejności):
TrA bracing (108), trapez/levator (36), cervical retraction (34), CCF Jull (31),
ULNT łokciowy (31), Codman (31), knee rocks (29).

## Głos (cue)

- System (seria 2, 3-2-1, ostatnie 10 s, koniec) — skopiowane z Fizjofy, nic nie generowane.
- Cue ćwiczeń — z `cdn.fizjofy.pl/cues/`, podpięte na razie do 21 „TO SAMO".
- **Physitrack ma własny polski lektor** w swoich wideo (`/pl/video_720p.mp4`,
  ścieżka audio z mową) — w odtwarzaczu jest wyciszony. Można go włączyć jako
  tymczasowy cue, ale to treść Physitrack (ta sama, z której wychodzimy).
- Własne cue dla reszty: `generate_cues.py` z Fizjofy (klucz ElevenLabs jest w
  `.env` Fizjofy). ~250 ćwiczeń × ~200 znaków ≈ **50 tys. znaków** kredytów ElevenLabs.
  Tekst cue trzeba najpierw napisać (z opisów ćwiczeń) — do Twojej akceptacji.

## Przerwy

W aktywnych programach (2263 pozycji):

| Typ serii | Pozycji | Mediana przerwy | ≥ 60 s |
|---|---|---|---|
| powtórzenia | 1536 | **60 s** | 876 |
| na czas (rozciąganie, mobilizacja) | 652 | 30 s | 156 |
| utrzymania (np. 10 × 10 s) | 75 | 60 s | 49 |

60 s pochodzi z danych (szablony/protokoły), nie z kodu. Stary widok pacjenta
przerwy w ogóle nie pokazywał, więc zmiana dotyczy tylko nowego odtwarzacza.

Propozycja reguł:
- rozciąganie, mobilność, neurodynamika, oddech: **15–20 s**
- stabilizacja, aktywacja, izometria szyi/barku: **30 s**
- siła z obciążeniem (RDL, przysiad, wiosłowanie, overhead press): **45–60 s**

## Kolejność

1. ✅ Odtwarzacz + poprawka cue (branch `trening-z-prowadzeniem`)
2. Przerwy wg reguł (skrypt na danych, po Twojej akceptacji)
3. Podmiana 21 „TO SAMO" na pętle Fizjofy + przegląd 30 WARIANTÓW
4. Import NOWYCH z Fizjofy do biblioteki (151 z pętlą i cue)
5. Vimeo 15 → R2 (do 6.01)
6. Cue dla reszty (ElevenLabs) i nagrania zamiast Physitrack
