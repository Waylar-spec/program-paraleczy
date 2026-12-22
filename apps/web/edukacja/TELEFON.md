# Poradniki na telefon: zasady

Wzór, który zaakceptował właściciel: `telefon-kifoza.mjs`. Szablon i lista bloków: `telefon.mjs` (obiekt `BLOK`).
Budowanie: `node edukacja/telefon.mjs <slug>` z `apps/web` → `PDF/edukacja-telefon/<slug>.pdf`.

## Badania i liczby
- Liczba trafia do poradnika tylko wtedy, gdy była przeczytana w abstrakcie albo pełnym tekście pracy (`epmc.py`). Nigdy z pamięci, z opisu wyszukiwarki ani ze starej ulotki.
- Najpierw aktualne wytyczne (NICE, WHO, APTA/JOSPT itp.), potem przeglądy i metaanalizy, potem duże RCT.
- Zapisz dokładnie, kogo badano, z czym porównano i jak duży był efekt. Skromny efekt opisz jako skromny. Związek to nie przyczyna. Procent badań to nie procent ludzi.
- Do każdego poradnika powstaje `zrodla/<slug>.md`: każda liczba z poradnika → praca, DOI/PMCID, dosłowny krótki fragment potwierdzający, uwagi o jakości.
- Wskazówek bez badań nie podpieraj badaniami. Oznacz je w `uwaga` jako praktyczne.

## Treść
- Prosty język, zwracanie się na „Ty”, krótkie zdania. Bez form zdradzających płeć pacjenta. Bez pauz (—), bez żargonu, bez straszenia.
- Głos: Wojciech Dymek, fizjoterapeuta, pierwsza osoba. Podejście neuro (P-DTR): jedna strona `neuro`, spójna z `jak-pracuje` w `teksty.mjs`. Nie przypisuj P-DTR wyników badań ani obietnic wyleczenia.
- Bez dawek leków i suplementów. Bez zaleceń zmiany leków.
- Punkt wyjścia: stara ulotka w `teksty*.mjs`. Zachowaj jej dobre rady i WSZYSTKIE objawy alarmowe; popraw to, co kłóci się z badaniami.

## Układ
- Długość etapów (`os`) musi zgadzać się z protokołem w bazie (`protocol_phases.duration_weeks`). Gdy temat nie ma protokołu, nie podawaj tygodni.
- 11–14 stron, jedna myśl na stronę, bez ściany tekstu. Kolejność: okładka, w skrócie, liczby z wykresami (co najmniej 2), co działa, wytyczne, plan tygodnia lub krok po kroku, ćwiczenia (jeśli pasują), „co robić, gdy…”, neuro, skala bólu i alarm, źródła + `stopka`.
- Wykres ma podpis mówiący, co i u kogo zmierzono. Słupki zaczynają się od zera. Bez dwóch osi. Kolory z szablonu.
- `rysunek: true` to kręgosłup z kifozą, tylko do kifozy. W innych poradnikach pomiń.
- Zdjęcia ćwiczeń: tylko własne, z `https://cdn.fizjofy.pl/posters/<nazwa>.jpg` (tylko odczyt), zmniejszone `sips -Z 760 -s formatOptions 70`, w `assets/`. Obejrzyj każde: ma pokazywać dokładnie to ćwiczenie. Nic z Physitrack.
- Po zbudowaniu obejrzyj KAŻDĄ stronę (`pdftoppm -r 96 -png`).
