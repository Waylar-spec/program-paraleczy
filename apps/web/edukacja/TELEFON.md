# Poradniki na telefon: zasady

Wzór, który zaakceptował właściciel: `telefon-kifoza.mjs`. Szablon i lista bloków: `telefon.mjs` (obiekt `BLOK`).
Budowanie: `node edukacja/telefon.mjs <slug>` z `apps/web` → `PDF/edukacja-telefon/<slug>.pdf`.

## Badania i liczby
- Liczba trafia do poradnika tylko wtedy, gdy była przeczytana w abstrakcie albo pełnym tekście pracy (`epmc.py`). Nigdy z pamięci, z opisu wyszukiwarki ani ze starej ulotki.
- Najpierw aktualne wytyczne (NICE, WHO, APTA/JOSPT itp.), potem przeglądy i metaanalizy, potem duże RCT.
- Zapisz dokładnie, kogo badano, z czym porównano i jak duży był efekt. Skromny efekt opisz jako skromny. Związek to nie przyczyna. Procent badań to nie procent ludzi.
- Do każdego poradnika powstaje `zrodla/<slug>.md`: każda liczba z poradnika → praca, DOI/PMCID, dosłowny krótki fragment potwierdzający, uwagi o jakości.
- Wskazówek bez badań nie podpieraj badaniami. Zaznacz to w pliku źródeł.

## Treść
- Prosty język, zwracanie się na „Ty”, krótkie zdania. Bez form zdradzających płeć pacjenta. Bez pauz (—), bez żargonu, bez straszenia.
- Głos: Wojciech Dymek, fizjoterapeuta, pierwsza osoba. Podejście neuro (P-DTR): jedna strona `neuro`, spójna z `jak-pracuje` w `teksty.mjs`. Nie przypisuj P-DTR wyników badań ani obietnic wyleczenia.
- Bez dawek leków i suplementów. Bez zaleceń zmiany leków.
- Punkt wyjścia: stara ulotka w `teksty*.mjs`. Zachowaj jej dobre rady i najważniejsze objawy alarmowe; popraw to, co kłóci się z badaniami.

## Ton: optymistyczny i neuro (życzenie właściciela, 23.12.2026)
Słowa wpływają na ból (nocebo i placebo). Pacjent ma skończyć czytać spokojniejszy i z poczuciem, że ma na to wpływ.
- Nagłówek i pierwsze zdanie strony mówią, co jest możliwe albo co pomaga. Zastrzeżenia o badaniach idą do jednego akapitu przy źródłach.
- Z prawdziwych liczb wybieraj te, które dodają otuchy, i pokazuj je od dobrej strony („67 na 100 nie skręciło kostki ponownie”). Nie zmieniaj liczb, nie zawyżaj efektu, nie obiecuj wyleczenia, nie ukrywaj niczego, co zmienia decyzję pacjenta.
- Unikaj: „nie obiecuję”, „to nie cud”, „tylko trochę albo wcale”, „nie daje gwarancji”, „zużycie”, „uszkodzenie”, „zwyrodnienie” bez wyjaśnienia, straszenia nawrotem.
- Pisz: ciało się adaptuje, układ nerwowy uczy się przez całe życie, czułość alarmu da się zmienić, gorszy dzień to nie krok wstecz.
- Perspektywa układu nerwowego przewija się przez cały poradnik, nie tylko przez stronę `neuro`. P-DTR opisuj jako sposób pracy gabinetu, bez przypisywania mu wyników badań.
- Objawy alarmowe: jedna spokojna ramka `lekarz` na przedostatniej stronie, bez czerwieni.

## Ciepło, leki, operacje (życzenie właściciela, sprawdzone 23.12.2026)
- Ciepło i ruch przed lekami. Dowody na ciepło są dla świeżego bólu krzyża (French 2006), dla świeżych skręceń brak: nie na miejsce gorące i spuchnięte.
- Leki to dodatek. Nie zniechęcaj do leków od lekarza i nie każ ich odstawiać.
- Najpierw fizjoterapia, tam gdzie są badania: ciasnota podbarkowa (Kanto 2025, Vandvik 2019), zmiany łąkotki z wiekiem (Sihvonen 2020). Nie pisz, że wszystkie operacje to placebo (Wartolowska 2014: około połowa badań). Zawsze wyjątki: uraz, złamanie, zerwanie, narastające osłabienie, mocno zniszczony staw.

## Układ (zmieniony po uwagach właściciela, 23.12.2026)
- W KAŻDYM: „Co robić, gdy…” (`sytuacja`) i „Twój program krok po kroku” (`os`, a bez protokołu `kroki` bez tygodni).
- BEZ ćwiczeń, mini-zestawów i „Zrób to dziś”: pacjent ma ćwiczenia w aplikacji. Dobre rady codzienne trafiają do „Co robić, gdy…”.
- BEZ szarych dopisków pod wykresami. `uwaga` jest jedna, przy źródłach: kogo i jak mało badano, czego nie wiadomo. To, co zmienia decyzję lub bezpieczeństwo pacjenta (kogo dotyczył wynik, kiedy do lekarza, nie grzać gorącego miejsca), stoi w głównym tekście.
- Tekst mówi pewnie, co się poprawiło, ale nie obiecuje, że to na pewno zasługa fizjoterapii.
- „Kiedy zadzwonić do lekarza”: blok `lekarz: [[od razu 112/SOR], [zadzwoń do lekarza]]`. Zostają prawdziwe nagłe sprawy (ogon koński, zakrzep, zerwanie, złamanie, udar, gorący staw z gorączką).
- „Krótka stopa” to dla pacjenta „ćwiczenie łuku stopy”.
- Długość etapów (`os`) musi zgadzać się z protokołem w bazie (`protocol_phases.duration_weeks`). Gdy temat nie ma protokołu, nie podawaj tygodni.
- Około 12 stron (mniej, jeśli się da), jedna myśl na stronę, bez ściany tekstu. Kolejność: okładka, w skrócie, liczby z wykresami (co najmniej 2), co działa, wytyczne, plan tygodnia, „co robić, gdy…”, program krok po kroku, neuro, skala bólu, kiedy do lekarza, źródła + `stopka`.
- Wykres ma podpis mówiący, co i u kogo zmierzono. Słupki zaczynają się od zera. Bez dwóch osi. Kolory z szablonu.
- `rysunek: true` to kręgosłup z kifozą, tylko do kifozy. W innych poradnikach pomiń.
- Po zbudowaniu obejrzyj KAŻDĄ stronę (`pdftoppm -r 96 -png`).
