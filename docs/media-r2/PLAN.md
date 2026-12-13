# Migracja mediów na R2 + odtwarzacz treningu

Stan na 13.12.2026. Termin twardy: **6 stycznia 2027 — wyłączenie Vimeo.**

## Co mamy dziś (299 ćwiczeń)

| Źródło mediów | Ćwiczeń | Ryzyko |
|---|---|---|
| Physitrack (hotlink `media.physitrack.com` + GIFy pobrane z ich API do Supabase) | **262** | Cudze treści, mogą zablokować w każdej chwili |
| Vimeo (Twoje nagrania) | **15** | **Znikają 6.01** |
| YouTube | 8 | Niskie, ale obce kanały |
| Twoje uploady w Supabase | kilka | OK |
| Bez mediów (oddechy, PRICE, aerobowe) | 14 | — |

Fizjofy ma już na R2 (`cdn.fizjofy.pl`) **187 pętli, 223 cue, posterów** — Twoje nagrania.
Około **25–40 ćwiczeń programu ma odpowiednik w Fizjofy** (lista: `duplikaty_fizjofy.csv`).

## Pliki do przejrzenia

- `vimeo_do_ratowania.csv` — 15 filmów, posortowane wg użycia. **Priorytet #1.**
- `duplikaty_fizjofy.csv` — ćwiczenia programu, które można podpiąć pod pętlę z Fizjofy.
  Wpisz w ostatniej kolumnie TAK / NIE / WARIANT.
- `physitrack_do_podmiany.csv` — 262 ćwiczenia na mediach Physitrack, posortowane wg
  liczby pacjentów. Góra listy = co nagrać najpierw.

## Etapy

### Etap 0 — ratowanie Vimeo (do 23.12, zapas przed 6.01)
1. Pobierz oryginały 15 filmów z vimeo.com → Manage videos → Download (najwyższa jakość).
   Lokalnie znalazłem tylko `Documents/Cwiczenia/Heel slides.mov`.
2. Wrzuć do `Documents/Cwiczenia/vimeo/` — dalej robi skrypt.

### Etap 1 — R2 (Ty w panelu Cloudflare, ja nic nie ruszam bez zgody)
1. Nowy bucket `paraleczy-media` (osobny od Fizjofy — zmiana w jednej apce nie zepsuje drugiej).
2. Custom domain **`media.paraleczy.pl`** (jeden poziom pod domeną — darmowy certyfikat
   Cloudflare go obejmuje; `cdn.program.paraleczy.pl` NIE, to ten sam problem co z www.program).
3. API token R2 (Object Read & Write tylko na ten bucket) → do `apps/web/.env.local`
   jako `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`. Nie do repo.
4. Koszt: free tier R2 = 10 GB + egress zawsze 0 zł. Przy ~300 pętlach po 0,3 MB to ~100 MB.

Struktura jak w Fizjofy (ten sam slug = para wideo + głos, bez tabelki mapującej):
```
loops/<slug>.mp4     wyciszona pętla, ≤1280 px, crf 30, +faststart
cues/<slug>.mp3      cue głosowy
posters/<slug>.jpg   miniatura (pierwsza klatka)
```

### Etap 2 — przeniesienie (ja, skryptem)
1. Vimeo 15 → `prepare_loops.py` (ten sam pipeline co Fizjofy) → R2 → podmiana URL w bazie.
2. Zaakceptowane duplikaty → kopia pętli/cue/posterów z bucketu Fizjofy do `paraleczy-media`.
3. Kolumny w `exercises`: `slug`, `loop_url`, `audio_cue_url`, `poster_url`.
   Stare `video_url` zostaje jako fallback, aż wszystko przejdzie.
4. Formularz „Dodaj ćwiczenie": upload mp4 prosto na R2 (zamiast pola na link Vimeo).

Odtwarzacz w programie już dziś obsługuje bezpośredni `.mp4` — po podmianie URL
pacjenci zobaczą wideo bez zmian w kodzie. Etap 2 da się więc zrobić przed Etapem 3.

### Etap 3 — „Rozpocznij trening" w panelu pacjenta
Na webie ma to sens: pacjenci i tak otwierają `/p/[kod]` na telefonie w przeglądarce,
a `<video>` + `<audio>` działa tam tak samo jak w Fizjofy (Fizjofy na webie robi dokładnie to).

- Pełny ekran, pętla wyciszona, `object-fit: contain`
- Cue głosowy na wejściu w ćwiczenie, ściszanie tła na czas cue
- Licznik: powtórzenia/serie z programu (nie tylko czas jak w Fizjofy), przerwa z odliczaniem,
  komunikaty systemowe („seria 2", „ostatnie 10 sekund", „zmień stronę")
- Pauza / pomiń / wstecz, wyłącznik głosu
- Na koniec: ocena bólu + oznaczenie jako wykonane (podpięcie pod istniejący adherence)
- Pułapki przeglądarki: dźwięk odblokowuje się dopiero po kliknięciu „Start" (iOS),
  ekran nie może gasnąć → Screen Wake Lock API (iOS 16.4+), PWA „dodaj do ekranu"

### Etap 4 — wyjście z Physitrack (ciągłe, po 6.01)
Nagrywasz wg `physitrack_do_podmiany.csv` od góry. Top 10 to ~800 przypisań pacjentów
(oddech przeponowy, TrA, kot-krowa, mostek, mobilizacja piersiowa…).
Cue głosowe dla nowych ćwiczeń: `generate_cues.py` z Fizjofy (ElevenLabs).

## Decyzje do podjęcia
1. Głos: ten sam co Fizjofy (spójnie, zero kosztu dla duplikatów), czy osobny „Para Leczy"?
   Cue Fizjofy mówią do użytkownika apki konsumenckiej — dla pacjentów może trzeba innego tonu.
2. Co z 6 ćwiczeniami Vimeo bez żadnego użycia (Heel digs, Heel rocks, Lód, Patella Mobilization,
   Towel Squash, Weight shifts) — przenosimy czy kasujemy?
3. Wewnętrzne duplikaty w programie (np. dwa „Mostek jednonóż", trzy „Dead Bug",
   trzy „Calf Raise") — scalamy przy okazji?
