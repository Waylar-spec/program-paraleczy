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

## Ton: optymistyczny i neuro (życzenie właściciela, 23.12.2026)
Słowa wpływają na ból (nocebo i placebo). Pacjent ma skończyć czytać spokojniejszy i z poczuciem, że ma na to wpływ.
- Nagłówek i pierwsze zdanie strony mówią, co jest możliwe albo co pomaga. Zastrzeżenia idą do `uwaga`, krótko i spokojnie.
- Z prawdziwych liczb wybieraj te, które dodają otuchy, i pokazuj je od dobrej strony („67 na 100 nie skręciło kostki ponownie”). Nie zmieniaj liczb, nie zawyżaj efektu, nie obiecuj wyleczenia, nie ukrywaj niczego, co zmienia decyzję pacjenta.
- Unikaj: „nie obiecuję”, „to nie cud”, „tylko trochę albo wcale”, „nie daje gwarancji”, „zużycie”, „uszkodzenie”, „zwyrodnienie” bez wyjaśnienia, straszenia nawrotem.
- Pisz: ciało się adaptuje, układ nerwowy uczy się przez całe życie, czułość alarmu da się zmienić, gorszy dzień to nie krok wstecz.
- Perspektywa układu nerwowego przewija się przez cały poradnik, nie tylko przez stronę `neuro`. P-DTR opisuj jako sposób pracy gabinetu, bez przypisywania mu wyników badań.
- Objawy alarmowe zostają jasne i pełne, poprzedzone spokojnym zdaniem, że zdarzają się rzadko, jeśli to prawda dla tematu.

## Ciepło, leki, operacje (życzenie właściciela, sprawdzone 23.12.2026)
- Ciepło i ruch przed lekami. Dowody na ciepło są dla świeżego bólu krzyża (French 2006), dla świeżych skręceń brak: nie na miejsce gorące i spuchnięte.
- Leki to dodatek. Nie zniechęcaj do leków od lekarza i nie każ ich odstawiać.
- Najpierw fizjoterapia, tam gdzie są badania: ciasnota podbarkowa (Kanto 2025, Vandvik 2019), zmiany łąkotki z wiekiem (Sihvonen 2020). Nie pisz, że wszystkie operacje to placebo (Wartolowska 2014: około połowa badań). Zawsze wyjątki: uraz, złamanie, zerwanie, narastające osłabienie, mocno zniszczony staw.
- Pierwsza strona kończy się blokiem „Zrób to dziś” z 3 prostymi rzeczami.

## Układ
- Długość etapów (`os`) musi zgadzać się z protokołem w bazie (`protocol_phases.duration_weeks`). Gdy temat nie ma protokołu, nie podawaj tygodni.
- 11–14 stron, jedna myśl na stronę, bez ściany tekstu. Kolejność: okładka, w skrócie, liczby z wykresami (co najmniej 2), co działa, wytyczne, plan tygodnia lub krok po kroku, ćwiczenia (jeśli pasują), „co robić, gdy…”, neuro, skala bólu i alarm, źródła + `stopka`.
- Wykres ma podpis mówiący, co i u kogo zmierzono. Słupki zaczynają się od zera. Bez dwóch osi. Kolory z szablonu.
- `rysunek: true` to kręgosłup z kifozą, tylko do kifozy. W innych poradnikach pomiń.
- Zdjęcia ćwiczeń: tylko własne, z `https://cdn.fizjofy.pl/posters/<nazwa>.jpg` (tylko odczyt), zmniejszone `sips -Z 760 -s formatOptions 70`, w `assets/`. Obejrzyj każde: ma pokazywać dokładnie to ćwiczenie. Nic z Physitrack.
- Po zbudowaniu obejrzyj KAŻDĄ stronę (`pdftoppm -r 96 -png`).
