// Trzy protokoły po urazach: zerwanie Achillesa, złamanie kostki, złamanie nadgarstka (każdy: po operacji lub bez).
//   node --env-file=.env.local protokoly-urazy.mjs [--apply | --rollback]
// Podstawa:
//  Achilles  — HSS Achilles Repair (2019–2023), Ohio State Achilles Repair (2022), University Hospitals Plymouth (bez operacji, 8/2025)
//  Kostka    — Mass General Brigham Ankle Fracture ORIF (10/2021), NLG NHS Weber B (12/2025), CUH NHS Weber A/B
//  Nadgarstek— Brigham and Women's (2/2021), UVA Health, Oxford University Hospitals (9/2024), Royal Berkshire (5/2023), Gloucestershire (1/2022)
// Id utworzonych wierszy: docs/audyt/protokoly-urazy-utworzone.json
import { createClient } from "@supabase/supabase-js"
import { existsSync, readFileSync, renameSync, writeFileSync } from "node:fs"
import { fileURLToPath } from "node:url"

const LOG = fileURLToPath(new URL("../../docs/audyt/protokoly-urazy-utworzone.json", import.meta.url))
const PRACT = "9aa0657a-af0d-4225-af22-9b0610dc00c2"
const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } })
const ok = ({ data, error }, co) => { if (error) throw new Error(`${co}: ${error.message}`); return data }

async function usun(l) {
  if (l.protocols.length && ok(await sb.from("patient_protocols").select("id").in("protocol_id", l.protocols), "pacjenci").length) throw new Error("Protokół ma już pacjentów — nie usuwam")
  if (l.templates.length && ok(await sb.from("patient_programs").select("id").in("template_id", l.templates), "programy").length) throw new Error("Szablon ma już programy — nie usuwam")
  if (l.protocols.length) {
    const f = ok(await sb.from("protocol_phases").select("id").in("protocol_id", l.protocols), "fazy")
    if (f.length) ok(await sb.from("protocol_phase_content").delete().in("phase_id", f.map((x) => x.id)), "treści")
    ok(await sb.from("protocol_supplements").delete().in("protocol_id", l.protocols), "suple")
    ok(await sb.from("protocol_phases").delete().in("protocol_id", l.protocols), "fazy")
    ok(await sb.from("rehabilitation_protocols").delete().in("id", l.protocols), "protokoły")
  }
  if (l.templates.length) {
    for (const t of ["program_template_surveys", "program_template_content", "program_template_items"]) ok(await sb.from(t).delete().in("template_id", l.templates), t)
    ok(await sb.from("program_templates").delete().in("id", l.templates), "szablony")
  }
  if (l.exercises.length) {
    for (const t of ["program_template_items", "patient_program_items"]) if (ok(await sb.from(t).select("id").in("exercise_id", l.exercises), t).length) throw new Error("Nowe ćwiczenie jest już używane gdzie indziej — nie usuwam")
    ok(await sb.from("exercises").delete().in("id", l.exercises), "ćwiczenia")
  }
}
if (process.argv.includes("--rollback")) {
  await usun(JSON.parse(readFileSync(LOG, "utf8")))
  renameSync(LOG, LOG.replace(".json", `.cofniete-${Date.now()}.json`))
  console.log("cofnięto"); process.exit(0)
}

// ── Nowe ćwiczenia, na razie bez filmu ─────────────────────────────────────
const SIAD = "Wspięcie na palce w siadzie", OBU = "Wspięcie na palce obunóż na podłodze", NADG = "Zginanie i prostowanie nadgarstka (bez ciężaru)"
const BLAT = "Podpór dłoni na blacie", REKA = "Unoszenie ręki nad głowę"
const NOWE = [
  { name: SIAD, name_en: "Seated heel raise", body_part: "Stopa / Kostka", category: "Siła", difficulty: 1, default_sets: 3, default_reps: 15,
    description: "Usiądź na krześle, stopy płasko na podłodze, kolana nad kostkami. 1. Unieś pięty jak najwyżej, ciężar na palcach i podstawie palucha 2. Przytrzymaj 2 sekundy 3. Powoli opuść pięty na podłogę. Pięta nie schodzi poniżej poziomu palców." },
  { name: OBU, name_en: "Double-leg heel raise on the floor", body_part: "Stopa / Kostka", category: "Siła", difficulty: 2, default_sets: 3, default_reps: 10,
    description: "Stań na płaskiej podłodze przy blacie, stopy na szerokość bioder. 1. Oprzyj dłonie o blat 2. Unieś obie pięty jak najwyżej, ciężar równo na obu nogach 3. Powoli opuść pięty na podłogę. Nie rób tego na stopniu: pięta nie może schodzić poniżej palców." },
  { name: NADG, name_en: "Active wrist flexion and extension", body_part: "Ręka / Nadgarstek", category: "Mobilność", difficulty: 1, default_sets: 3, default_reps: 10,
    description: "Połóż przedramię na stole, dłoń wystaje poza krawędź, palce luźne. 1. Unieś dłoń do góry, aż poczujesz lekkie ciągnięcie, przytrzymaj 5 sekund 2. Opuść dłoń w dół i znów przytrzymaj 5 sekund. Ruch robi nadgarstek, a nie palce. Nie pomagaj drugą ręką." },
  { name: BLAT, name_en: "Weight bearing through the hand on a table", body_part: "Ręka / Nadgarstek", category: "Siła", difficulty: 2, default_sets: 3, default_reps: 5,
    description: "Stań przy stabilnym stole i połóż na nim płasko całą dłoń, łokieć prosty. 1. Powoli przenieś na rękę część ciężaru ciała 2. Przytrzymaj 5–10 sekund 3. Odciąż rękę. Zacznij od mniej więcej jednej czwartej ciężaru i dokładaj stopniowo, bez ostrego bólu nadgarstka." },
  { name: REKA, name_en: "Active shoulder elevation", body_part: "Bark", category: "Mobilność", difficulty: 1, default_sets: 3, default_reps: 10,
    description: "Usiądź prosto lub stań. 1. Unieś rękę przodem jak najwyżej nad głowę 2. Przytrzymaj 2 sekundy i powoli opuść 3. Potem unieś ją bokiem w ten sam sposób. Zapobiega sztywnieniu barku, gdy ręka jest w gipsie lub ortezie." },
]

const QS = "Quad Set (izometria czworogłowego)", SLR = "Straight Leg Raise (SLR)", ODW = "Odwodzenie biodra w leżeniu bokiem", CLAM = "Odwodzenie w leżeniu bokiem — clamshell"
const DEAD = "Dead Bug", POMPA = "Pompowanie stopą (Ankle Pumps)", KRAZ = "Krążenia kostki – CARS", RECZNIK = "Zbieranie chusteczek palcami stopy (Towel Scrunching)", SHORT = "Short Foot Exercise"
const CIEZAR = "Weight shifts — przenoszenie ciężaru", EWER = "Ewersja stopy z gumą oporową", GUMA = "Naprzemienne napięcia stóp z gumą", BALANS = "Single leg Balance", MOSTEK = "Mostek (Glute Bridge)", MOSTEK1 = "Mostek jednonóż"
const MINI = "Mini Squat (ostrożnie — zakres do granicy bólu)", ROWER = "Stationary Bike (niski opór)", LYDKA1 = "Wspięcie na palce — jednonóż (Single-Leg Calf Raise)", STEP = "Step Up (10cm, bez bólu)", DOWN = "Step Down (eccentric)"
const NIEST = "Balans jednonóż na niestabilnym podłożu", MC1 = "Martwy ciąg jednonóż", PRZEDNI = "Przysiad przedni", BOK = "Chód bokiem z gumą", PALCE = "Chodzenie na palcach (Toe Walking)", STOPIEN = "Calf Raise"
const BIEG = "Stopniowy powrót do biegania", SKOKI = "Skoki obunóż z kontrolowanym lądowaniem", PROGR = "Progresja skoków", KIER = "Bieg z zmianami kierunku", PILKA = "Balans jednonóż z łapaniem piłki", J1 = "Przysiad jednonóż"
const BRZUCH = "Rozciąganie brzuchatego o ścianę", PLASZCZ = "Rozciąganie płaszczkowatego", ZEGAR = "Wykroki dookoła zegara"
const SLIZGI = "Tendon Gliding (ślizgi ścięgien)", KCIUK = "Opozycja kciuka", LOKIEC = "Zginanie i prostowanie łokcia", PRON = "Pronacja / supinacja przedramienia", KREGI = "Kręgi nadgarstka (Wrist Circles)", PILECZKA = "Ściskanie piłki"
const RPROST = "Rozciąganie prostowników nadgarstka", RZGIN = "Rozciąganie zginaczy nadgarstka", WYPR = "Koncentryczno-ekscentryczny wyprost nadgarstka", ZGIE = "Ekscentryczno-koncentryczne zgięcie nadgarstka"
const OPRON = "Oporowana pronacja przedramienia", OSUP = "Oporowana supinacja przedramienia", SCIANA = "Rozsuwanie łopatek przy ścianie", PLANK = "Plank", POMPKA = "Pompka", FARMER = "Spacer farmera (Farmer's Carry)", WIOSLO = "Wiosłowanie w klęku podpartym"

const LEKARZ = "• Zalecenia lekarza prowadzącego lub operatora są zawsze ważniejsze niż ten plan"
const ZAKRZEP = "• Silny ból, obrzęk i ocieplenie łydki; przy duszności lub bólu w klatce dzwoń pod 112"
const GIPS_NOGA = "• Gips lub orteza uciska, palce są zimne, sine albo drętwe\n• Gorączka, wyciek lub narastające zaczerwienienie rany"

const PROTOKOLY = [
  // ═════════════════════════ ACHILLES ═════════════════════════
  { name: "Zerwanie Ścięgna Achillesa — po Szyciu lub bez Operacji", skrot: "Zerwany Achilles", body: "Stopa / Kostka", survey: "FAAM%",
    supl: { "BICAPS collagen": "Wsparcie regeneracji: kolagen to główny budulec ścięgna", "BICAPS C 1000": "Witamina C bierze udział w tworzeniu kolagenu, potrzebnego do gojenia", "BICAPS D3 2000": "Wsparcie mięśni i kości w czasie mniejszej aktywności", "BICAPS mag B6": "Wsparcie pracy mięśni w czasie odbudowy siły łydki" },
    indication: "Świeże całkowite zerwanie ścięgna Achillesa: po szyciu albo leczone zachowawczo w bucie ortopedycznym z klinami. NIE stosować bez planu od operatora przy ponownym zerwaniu, starym zerwaniu i po przeszczepie lub przeniesieniu ścięgna. Ból Achillesa bez zerwania: protokół „Tendinopatia Achillesa”.",
    description: `Ścięgno musi zrosnąć się w odpowiedniej długości. Zbyt wczesne rozciąganie wydłuża je na stałe i łydka traci siłę wybicia, dlatego do 12. tygodnia w ogóle nie rozciągamy łydki. Podstawa: Hospital for Special Surgery (2019–2023) i Ohio State University (2022) po szyciu, University Hospitals Plymouth NHS (2025) bez operacji. Terminy liczymy od operacji lub od urazu, a o przejściu decydują kryteria.

OBCIĄŻANIE W BUCIE WG OŚRODKA:
• Po szyciu, ostrożnie (HSS): bez obciążania do 4. tygodnia, potem 25% → 50% → 75% → 100% w tygodniach 4–7, wyjście z buta od 8. tygodnia
• Po szyciu, szybciej (Ohio State): obciążanie w bucie z klinami od 2. tygodnia, wyjście z buta ok. 8. tygodnia
• Bez operacji (Plymouth): ok. 2 tygodnie gipsu, potem but i obciążanie w granicach bólu, kąt zmniejszany stopniowo, wyjście z buta po 8–9 tygodniach noszenia, czyli ok. 10–11 tygodni od urazu

Schemat klinów i obciążania ustala lekarz. Największe ryzyko ponownego zerwania jest w pierwszych tygodniach po odstawieniu buta.`,
    fazy: [
      { n: "Faza 1 — Gips lub szyna (tyg. 0–2)", w: 2, s: 7,
        goals: "Ochrona ścięgna\nZmniejszenie obrzęku\nUtrzymanie siły uda i bioder",
        intro: "Stopa jest unieruchomiona palcami w dół, żeby końce ścięgna mogły się zrosnąć. Twoje zadanie to odpoczynek z nogą w górze i utrzymanie siły uda, bioder i brzucha.",
        rules: `${LEKARZ}
• Noga wyżej przez większość dnia, najlepiej na dwóch poduszkach
• Chodzisz o kulach, bez stawania na tej nodze, chyba że lekarz zalecił inaczej
• Leki przeciwzakrzepowe bierz dokładnie tak, jak zalecił lekarz

🚫 BEZWZGLĘDNIE NIE
• Nie zdejmuj szyny i nie mocz gipsu
• Nie próbuj ruszać stopą „na sprawdzenie”

⚠️ PILNIE SKONTAKTUJ SIĘ ZE SZPITALEM LUB LEKARZEM:
${ZAKRZEP}
${GIPS_NOGA}

KRYTERIA PRZEJŚCIA DO FAZY 2:
• Kontrola lekarska i zamiana gipsu na but ortopedyczny
• Rana zagojona (po operacji)
• Bezpieczny chód o kulach
• Ból i obrzęk pod kontrolą`,
        ex: [
          [QS, 3, 10, 5, "Kilka razy dziennie, noga leży w szynie."],
          [SLR, 3, 10, null, "Z gipsem noga jest ciężka: rób mniej powtórzeń, jeśli kolano się ugina."],
          [ODW, 3, 10, null, "Leżysz na zdrowym boku, chora noga na górze."],
          [CLAM, 3, 10, null, "Szyna oparta wygodnie na poduszce."],
          [DEAD, 3, 8, null, "Utrzymuje siłę brzucha. Stopa nie dotyka podłogi, więc ścięgno jest bezpieczne."],
        ] },
      { n: "Faza 2 — But z klinami (tyg. 3–6)", w: 4, s: 7,
        goals: "Stopniowe obciążanie w bucie\nRuch stopy w dół bez rozciągania ścięgna\nAktywacja drobnych mięśni stopy",
        intro: "Zaczynasz obciążać nogę, ale tylko w bucie. Kliny pod piętą skracają drogę ścięgna i chronią je przed rozciągnięciem. Wyjmujesz je po kolei, w terminach od lekarza.",
        rules: `${LEKARZ}
• But nosisz także w nocy, dopóki lekarz nie pozwoli go zdejmować
• Obciążanie i liczbę klinów zmieniaj tylko według planu od lekarza
• Ćwiczenia stopy rób na siedząco i bez buta tylko wtedy, gdy lekarz pozwolił go zdejmować. Jeśli nie, pomiń trzy ostatnie
• Ból podczas ćwiczeń maks. 3/10

🚫 BEZWZGLĘDNIE NIE
• Nie przyciągaj palców do siebie powyżej kąta prostego
• Nie rozciągaj łydki ani nie pomagaj sobie ręcznikiem lub ręką
• Nie stawaj na nodze bez buta, nawet na chwilę w nocy

⚠️ PILNIE SKONTAKTUJ SIĘ ZE SZPITALEM LUB LEKARZEM:
• „Strzał” lub nagły ból w łydce albo nagła utrata siły stopy
${ZAKRZEP}
${GIPS_NOGA}

KRYTERIA PRZEJŚCIA DO FAZY 3:
• Zgoda lekarza na dalsze obciążanie
• Chód w bucie bez nasilania bólu
• Stopa dochodzi sama do kąta prostego, bez dociągania
• Ból ≤ 3/10 i obrzęk, który nie narasta`,
        ex: [
          [QS, 3, 10, 5, "Możesz robić w bucie."],
          [SLR, 3, 12, null, "W bucie."],
          [ODW, 3, 12, null, "W bucie."],
          [CLAM, 3, 12, null, null],
          [POMPA, 3, 10, null, "INACZEJ niż na filmie: stopa swobodnie w dół, a w górę tylko do kąta prostego. Bez dociągania."],
          [RECZNIK, 2, 10, null, "Na siedząco, pięta na podłodze, stopa lekko wysunięta przed kolano."],
          [SIAD, 3, 10, null, "Od ok. 4. tygodnia i tylko bez bólu. Ciężar samej nogi, nic na kolana."],
        ] },
      { n: "Faza 3 — Wyjście z buta (tyg. 7–12)", w: 6, s: 5,
        goals: "Chód w zwykłym bucie bez utykania\nRówne wspięcie na palce obunóż\nRównowaga na jednej nodze",
        intro: "Stopniowo zamieniasz but ortopedyczny na zwykły, z podkładką pod piętą. To czas największego ryzyka ponownego zerwania, więc uważaj na schodach, mokrej podłodze i przy nagłym ruszaniu z miejsca.",
        rules: `${LEKARZ}
• Z buta wychodzisz stopniowo: najpierw po domu, potem na zewnątrz. Po operacji zwykle od 8. tygodnia, bez operacji zwykle od 10.–11. tygodnia od urazu
• Ćwiczenia w staniu zaczynasz dopiero, gdy wolno Ci stać bez buta
• W zwykłym bucie noś podkładkę pod piętą; bez operacji zwykle do ok. 6 miesięcy
• Nie chodź boso, na schodach w dół trzymaj się poręczy

🚫 NADAL NIE
• Bez rozciągania łydki
• Bez wspięć na stopniu z opuszczaniem pięty
• Bez biegania, skoków, szybkiego marszu i chodzenia pod strome górki

⚠️ „Strzał” lub nagły ból w łydce albo brak siły do wspięcia: nie obciążaj nogi i jedź na SOR.

KRYTERIA PRZEJŚCIA DO FAZY 4:
• Chód bez buta, kul i utykania
• 10 równych wspięć na palce obunóż
• Stanie na jednej nodze 30 s
• Wchodzenie po schodach naprzemiennie
• Ból ≤ 3/10`,
        ex: [
          [SIAD, 3, 15, null, "Gdy jest łatwo, połóż na kolanach 2–5 kg."],
          [CIEZAR, 3, 10, null, "Przy blacie, w bucie z podkładką pod piętą."],
          [OBU, 3, 10, null, "Dopiero po wyjściu z buta ortopedycznego. Na początku większość ciężaru na zdrowej nodze i rękach."],
          [EWER, 3, 12, null, "Lekka guma, stopa skierowana lekko w dół."],
          [SHORT, 3, 8, 5, "Najpierw na siedząco."],
          [MINI, 3, 10, null, "Płytko, pięty na podłodze. Zatrzymaj się, zanim poczujesz ciągnięcie w łydce."],
          [MOSTEK, 3, 12, null, null],
          [BALANS, 3, null, 20, "Przy blacie, w bucie sportowym."],
        ] },
      { n: "Faza 4 — Siła łydki (tyg. 13–24)", w: 12, s: 3,
        goals: "Wspięcie na palce na jednej nodze\nSiła całej nogi\nPewne schody i dłuższe marsze",
        intro: "Najważniejsze ćwiczenie tej fazy to wspięcie na palce, najpierw na dwóch, potem na jednej nodze. Siła łydki wraca powoli, często przez wiele miesięcy, i to jest normalne.",
        rules: `• 3× w tygodniu, dzień przerwy między treningami
• Kolejność wspięć: dwie nogi → w górę na dwóch, w dół na jednej → jedna noga
• Dbaj o wysokość wspięcia, nie tylko o liczbę powtórzeń
• Rozciąganie tylko wtedy, gdy ustalimy, że brakuje Ci zakresu
• Ból maks. 3/10, sztywność rano nie większa niż dzień wcześniej

🚫 Unikaj
• Opuszczania pięty poniżej stopnia
• Biegania, podskoków i nagłych startów
• Drabiny i skakania z wysokości

⚠️ „Strzał” lub nagły ból w łydce: nie obciążaj nogi i jedź na SOR.

KRYTERIA PRZEJŚCIA DO FAZY 5:
• Minęło 6 miesięcy
• Wspięcia na jednej nodze: co najmniej 80% drugiej strony (liczba i wysokość)
• Stanie na jednej nodze jak na zdrowej
• Zejście ze stopnia 20 cm z dobrą kontrolą
• 30 min szybkiego marszu bez bólu i obrzęku`,
        ex: [
          [OBU, 3, 15, null, "Potem w górę na dwóch nogach, a w dół na operowanej lub kontuzjowanej."],
          [LYDKA1, 3, 8, null, "Dopiero gdy zrobisz 3×15 obunóż. Na płaskiej podłodze, przy ścianie."],
          [STEP, 3, 10, null, null],
          [DOWN, 3, 10, null, "Zacznij od stopnia 10 cm."],
          [MC1, 3, 10, null, null],
          [BOK, 3, 10, null, null],
          [NIEST, 3, null, 30, null],
          [PALCE, 3, null, 30, "Dopiero gdy wspięcie na jednej nodze jest możliwe."],
        ] },
      { n: "Faza 5 — Bieganie i sport (od 25. tyg.)", w: 16, s: 3,
        goals: "Powrót do biegania\nSkoki i zmiany kierunku\nPełna siła łydki",
        intro: "Ścięgno uczy się znowu pracować jak sprężyna. Do biegania wracasz po teście siły łydki, a do sportu z nagłymi startami zwykle po 9–12 miesiącach.",
        rules: `ZASADY fazy 5:
• Bieg dopiero, gdy siła i wysokość wspięć to co najmniej 80% drugiej nogi
• Skoki i zmiany kierunku dopiero przy 90%, i gdy trucht jest bez bólu
• Bieg i skoki nie w tym samym dniu co ciężkie wspięcia
• Zwiększaj tylko jedną rzecz naraz: czas, tempo albo częstość

KRYTERIA powrotu do sportu:
• Po operacji zwykle 9–12 miesięcy, bez operacji pełny powrót zwykle 8–12 miesięcy
• Siła łydki i testy skoków co najmniej 90% drugiej nogi
• Zgoda lekarza lub fizjoterapeuty

KIEDY WRÓCIĆ DO FAZY 4 / NAPISAĆ DO FIZJOTERAPEUTY:
• Ból > 3/10 lub obrzęk utrzymuje się dłużej niż 2 dni
• Poranna sztywność rośnie z tygodnia na tydzień
• „Strzał” lub nagły ból w łydce: nie obciążaj nogi i jedź na SOR`,
        ex: [
          [LYDKA1, 3, 15, null, "Dołóż plecak lub hantel, gdy 15 powtórzeń jest łatwe."],
          [STOPIEN, 3, 10, null, "Na stopniu, stopniowo coraz niżej. Zacznij od dwóch nóg."],
          [BIEG, 1, null, 1200, "Osobny dzień. Zaczynaj od 4 min marszu i 1 min truchtu, po płaskim."],
          [SKOKI, 3, 8, null, "Ciche lądowanie, ciężar równo na obu nogach."],
          [PROGR, 3, 6, null, "Z dwóch nóg na jedną, na końcu jednonóż."],
          [KIER, 4, 6, null, "Najpierw łagodne łuki."],
          [PILKA, 3, 10, null, null],
        ] },
    ] },
  // ═════════════════════════ KOSTKA ═════════════════════════
  { name: "Złamanie Kostki — po Zespoleniu lub bez Operacji", skrot: "Złamana kostka", body: "Stopa / Kostka", survey: "FAAM%",
    supl: { "BICAPS D3 2000": "Witamina D pomaga utrzymać zdrowe kości", "BICAPS collagen": "Wsparcie regeneracji: kolagen buduje kości i więzadła", "BICAPS C 1000": "Witamina C bierze udział w tworzeniu kolagenu, potrzebnego do gojenia", "BICAPS mag B6": "Wsparcie pracy mięśni w czasie odbudowy siły nogi" },
    indication: "Złamanie kostki bocznej, przyśrodkowej lub obu: po zespoleniu płytką lub śrubami albo leczone bez operacji w gipsie lub bucie (np. stabilne Weber A/B). NIE stosować bez planu od operatora przy złamaniu powierzchni stawowej piszczeli (pilon), kości skokowej lub piętowej i przy opóźnionym zroście.",
    description: `Kość zrasta się zwykle ok. 6 tygodni, ale sztywność i obrzęk trwają dłużej, obrzęk nawet do 6 miesięcy. Podstawa: Mass General Brigham (2021) po zespoleniu, Northern Lincolnshire and Goole NHS (2025) i Cambridge University Hospitals bez operacji. Terminy są orientacyjne, o przejściu decydują kryteria i zdjęcie RTG.

OBCIĄŻANIE:
• Po zespoleniu: wyłącznie według operatora. Szczególnie gdy stabilizowano więzozrost lub złamane były obie kostki, okres bez obciążania może być dłuższy
• Stabilne złamanie bez operacji: zwykle od razu w bucie, w granicach bólu, ok. 6 tygodni. Odstawienie buta i kul po 6–8 tygodniach

Stabilne złamanie bez operacji goi się szybciej niż w tabeli faz: jeśli pacjent spełnia kryteria, przejdź dalej wcześniej. Do sportu wraca się wtedy często po 8–12 tygodniach.`,
    fazy: [
      { n: "Faza 1 — Zrost kości (tyg. 0–6)", w: 6, s: 7,
        goals: "Ochrona złamania\nZmniejszenie obrzęku\nUtrzymanie siły uda i bioder\nWczesny ruch stopy, gdy lekarz pozwoli",
        intro: "Kość potrzebuje ok. 6 tygodni na zrost. W tym czasie dbasz o obrzęk, utrzymujesz siłę całej nogi i zaczynasz delikatnie ruszać stopą, gdy tylko lekarz na to pozwoli.",
        rules: `${LEKARZ}
• Obciążaj nogę dokładnie tyle, ile pozwolił lekarz. Jeśli nie wiesz ile, zapytaj, zanim staniesz
• Noga wyżej kilka razy dziennie, najlepiej powyżej poziomu serca
• Ćwiczenia stopy (pompowanie, krążenia, ręcznik) tylko wtedy, gdy wolno Ci zdejmować but lub ortezę. W gipsie rób cztery pierwsze
• Ruch stopy bez dociągania, w granicach lekkiego dyskomfortu

🚫 BEZWZGLĘDNIE NIE
• Nie stawaj na nodze bez buta lub ortezy
• Nie prowadź auta w bucie ortopedycznym

⚠️ PILNIE SKONTAKTUJ SIĘ ZE SZPITALEM LUB LEKARZEM:
${ZAKRZEP}
${GIPS_NOGA}
• Nagłe nasilenie bólu lub nowe zniekształcenie kostki

KRYTERIA PRZEJŚCIA DO FAZY 2:
• Zgoda lekarza na obciążanie, zwykle po kontrolnym RTG
• Ból ≤ 3/10
• Mały obrzęk
• Coraz większy zakres ruchu stopy`,
        ex: [
          [QS, 3, 10, 5, "Możesz robić w gipsie lub bucie."],
          [SLR, 3, 10, null, "W gipsie lub bucie, kolano całkiem proste."],
          [ODW, 3, 10, null, null],
          [CLAM, 3, 12, null, null],
          [POMPA, 3, 15, null, "Tylko po zdjęciu buta, za zgodą lekarza. 3–4× dziennie."],
          [KRAZ, 2, 8, null, "Małe, powolne kółka w obie strony, bez dociągania."],
          [RECZNIK, 2, 10, null, "Na siedząco, bez obciążania nogi."],
        ] },
      { n: "Faza 2 — Chód i ruch (tyg. 7–12)", w: 6, s: 5,
        goals: "Chód bez buta i utykania\nPełny zakres ruchu stopy\nPoczątek wzmacniania",
        intro: "Odstawiasz but i kule. Kostka będzie sztywna i może puchnąć wieczorem, to normalne po unieruchomieniu. Teraz najważniejszy jest równy chód i odzyskanie ruchu.",
        rules: `${LEKARZ}
• But odstawiaj stopniowo: najpierw po domu, potem na zewnątrz
• Lepiej iść wolniej i równo niż szybko i utykając
• Ćwiczenia w staniu zaczynasz dopiero po zgodzie na pełne obciążanie
• Auto dopiero, gdy chodzisz swobodnie bez buta i możesz gwałtownie zahamować

🚫 Unikaj
• Biegania, skoków i chodzenia po nierównym terenie
• Rozciągania na siłę

KRYTERIA PRZEJŚCIA DO FAZY 3:
• Równy chód w zwykłych butach
• Zakres ruchu stopy jak po zdrowej stronie
• Brak bólu i obrzęku po ćwiczeniach
• 15 równych wspięć na palce obunóż`,
        ex: [
          [KRAZ, 2, 10, null, "Pełne, dokładne kółka."],
          [GUMA, 3, 12, null, "Lekka guma. Zacznij, gdy ruch stopy bez oporu jest prawie pełny."],
          [EWER, 3, 12, null, null],
          [BRZUCH, 3, null, 30, "Po odstawieniu buta. Ciągnięcie w łydce, nie ból z przodu kostki."],
          [CIEZAR, 3, 10, null, "Przy blacie, coraz więcej na kontuzjowaną nogę."],
          [OBU, 3, 10, null, "Najpierw większość ciężaru na zdrowej nodze, potem po równo."],
          [BALANS, 3, null, 20, "Przy blacie."],
          [ROWER, 1, null, 600, "Bez oporu, 10 minut."],
        ] },
      { n: "Faza 3 — Siła i kontrola (tyg. 13–16)", w: 4, s: 4,
        goals: "Wspięcie na palce na jednej nodze\nStabilna kostka na jednej nodze\nSwobodne schody",
        intro: "Kość jest już mocna, teraz pracujemy nad siłą i równowagą. To one decydują, czy kostka będzie pewna na schodach, w lesie i na nierównym chodniku.",
        rules: `• 3–4× w tygodniu
• Kolano zawsze nad środkiem stopy
• Lekki obrzęk wieczorem jest w porządku, jeśli rano znika
• Ból maks. 3/10

🚫 Unikaj
• Biegania i skoków
• Sportu kontaktowego

KRYTERIA PRZEJŚCIA DO FAZY 4:
• Dobra kontrola na jednej nodze we wszystkich ćwiczeniach
• 15 wspięć na palce na jednej nodze
• Schody w górę i w dół bez trzymania i bez bólu`,
        ex: [
          [LYDKA1, 3, 10, null, "Przy ścianie, pełna wysokość."],
          [PLASZCZ, 3, null, 30, null],
          [STEP, 3, 12, null, null],
          [DOWN, 3, 10, null, "Zacznij od stopnia 10 cm."],
          [MOSTEK1, 3, 10, null, null],
          [MC1, 3, 10, null, null],
          [BOK, 3, 10, null, null],
          [NIEST, 3, null, 30, "Złożony ręcznik lub poduszka, przy ścianie."],
        ] },
      { n: "Faza 4 — Pierwsze skoki (tyg. 17–20)", w: 4, s: 3,
        goals: "Skoki obunóż bez bólu\nSzybki marsz 30 minut\nSiła łydki zbliżona do zdrowej nogi",
        intro: "Uczymy kostkę znowu przyjmować uderzenie. Zaczynamy od małych podskoków na dwóch nogach i szybkiego marszu. Bieganie przyjdzie w następnej fazie.",
        rules: `• 3× w tygodniu, dzień przerwy po skokach
• Skoki dopiero, gdy zrobisz 3×15 wspięć na jednej nodze
• Cicho i miękko: jeśli lądowanie słychać, zmniejsz wysokość

🚫 Jeszcze nie
• Biegania i sportu z nagłymi zwrotami

KRYTERIA PRZEJŚCIA DO FAZY 5:
• Wspięcia na palce co najmniej 90% drugiej nogi
• 30 min szybkiego marszu bez bólu i obrzęku
• Podskoki obunóż bez bólu
• Brak lęku przed obciążeniem nogi`,
        ex: [
          [LYDKA1, 3, 15, null, null],
          [SKOKI, 3, 8, null, "Najpierw samo odbicie na palcach, potem małe skoki."],
          [PRZEDNI, 3, 10, null, null],
          [ZEGAR, 3, 8, null, null],
          [MC1, 3, 10, null, "Dołóż ciężar."],
          [PILKA, 3, 10, null, null],
        ] },
      { n: "Faza 5 — Powrót do sportu (od 5. miesiąca)", w: 12, s: 3,
        goals: "Powrót do biegania\nZmiany kierunku i skoki jednonóż\nPewna kostka w sporcie",
        intro: "Ostatni etap: bieganie, skoki i ruchy z Twojej dyscypliny. Wracasz krok po kroku i po testach, nie tylko dlatego, że nic nie boli.",
        rules: `ZASADY fazy 5:
• Najpierw marsz z truchtem, potem ciągły bieg, na końcu zmiany kierunku
• Zmiany kierunku i skoki jednonóż dopiero, gdy marsz z truchtem jest bez bólu i obrzęku
• Trening bez kontaktu, potem pełny trening, na końcu mecz

KRYTERIA powrotu do sportu:
• Program biegowy skończony bez bólu i obrzęku
• Testy siły i skoków co najmniej 90% drugiej nogi
• Zgoda lekarza

KIEDY WRÓCIĆ DO FAZY 4 / NAPISAĆ DO FIZJOTERAPEUTY:
• Ból > 3/10 lub obrzęk utrzymuje się dłużej niż 2 dni
• Uczucie „uciekania” kostki
• Ból w miejscu płytki lub śrub przy każdym treningu`,
        ex: [
          [BIEG, 1, null, 1200, "Osobny dzień. Zaczynaj od 4 min marszu i 1 min truchtu."],
          [PROGR, 3, 6, null, "Z dwóch nóg na jedną, na końcu jednonóż."],
          [KIER, 4, 6, null, "Najpierw łagodne łuki, potem ostrzejsze zwroty."],
          [J1, 3, 8, null, null],
          [STOPIEN, 3, 12, null, null],
          [PILKA, 3, 12, null, "Na niestabilnym podłożu."],
        ] },
    ] },
  // ═════════════════════════ NADGARSTEK ═════════════════════════
  { name: "Złamanie Nadgarstka — po Gipsie lub po Operacji Płytką", skrot: "Złamany nadgarstek", body: "Ręka / Nadgarstek", survey: "QuickDASH%",
    supl: { "BICAPS D3 2000": "Witamina D pomaga utrzymać zdrowe kości", "BICAPS C 1000": "Witamina C bierze udział w tworzeniu kolagenu, potrzebnego do gojenia", "BICAPS collagen": "Wsparcie regeneracji: kolagen buduje kości i więzadła", "BICAPS mag B6": "Wsparcie pracy mięśni w czasie odbudowy siły ręki" },
    indication: "Złamanie dalszego końca kości promieniowej (typowe po upadku na rękę): leczone w gipsie lub ortezie albo zespolone płytką. NIE stosować przy złamaniu kości łódeczkowatej, przy stabilizacji drutami lub stabilizatorem zewnętrznym i przy złamaniu kilku kości bez planu od lekarza.",
    description: `Po zdjęciu gipsu nadgarstek jest sztywny i słaby, a pełny powrót może trwać wiele miesięcy. Najważniejsze od pierwszego dnia: ruszać palcami, łokciem i barkiem, żeby nie zesztywniały. Podstawa: Brigham and Women's Hospital (2021) i UVA Health po operacji, Oxford University Hospitals (2024), Royal Berkshire (2023) i Gloucestershire NHS (2022) także bez operacji. Terminy liczymy od urazu lub operacji.

OD KTÓREJ FAZY ZACZĄĆ:
• Gips lub orteza bez operacji: faza 1 do zdjęcia gipsu, zwykle 4–6 tygodni
• Po operacji płytką: faza 1 tylko ok. 2 tygodnie, potem ręcznie przełącz na fazę 2, jeśli operator pozwolił na ruch nadgarstka. Orteza zostaje poza ćwiczeniami, a wzmacnianie i tak zaczyna się najwcześniej po 6 tygodniach

PODPIERANIE SIĘ NA RĘCE: najwcześniej po 6 tygodniach. Przy złamaniu wchodzącym do stawu dopiero po 10–12 tygodniach i za zgodą operatora.`,
    fazy: [
      { n: "Faza 1 — Gips lub orteza (tyg. 0–5)", w: 5, s: 7,
        goals: "Ochrona złamania\nZmniejszenie obrzęku dłoni\nRuchome palce, łokieć i bark",
        intro: "Nadgarstek jest unieruchomiony, ale reszta ręki ma pracować od pierwszego dnia. Palce, które nie ruszają się przez kilka tygodni, sztywnieją szybciej niż sam nadgarstek.",
        rules: `${LEKARZ}
• Dłoń trzymaj powyżej serca, a palce zginaj i prostuj co godzinę
• Lekkie czynności są w porządku: ubieranie, jedzenie, pisanie na klawiaturze
• Po operacji: do fazy 2 przechodzisz zwykle po ok. 2 tygodniach

🚫 BEZWZGLĘDNIE NIE
• Nie podpieraj się na tej ręce i nie dźwigaj
• Nie ściskaj mocno, nie pchaj i nie ciągnij
• Nie prowadź auta w gipsie lub ortezie

⚠️ PILNIE SKONTAKTUJ SIĘ ZE SZPITALEM LUB LEKARZEM:
• Gips uciska, palce są sine, zimne albo nie możesz nimi ruszać
• Narastające drętwienie lub mrowienie palców
• Bardzo silny ból, a do tego skóra jest napięta, błyszcząca, spocona lub zmienia kolor
• Gorączka, wyciek lub zaczerwienienie rany

KRYTERIA PRZEJŚCIA DO FAZY 2:
• Zdjęty gips albo zgoda operatora na ruch nadgarstka
• Pełna pięść i pełny wyprost palców, lub wyraźna poprawa
• Ból ≤ 3/10 w spoczynku`,
        ex: [
          [SLIZGI, 3, 10, null, "Co 1–2 godziny po kilka powtórzeń. Tyle ruchu, na ile pozwala gips."],
          [KCIUK, 3, 10, null, "Dotknij po kolei każdego palca, jeśli gips na to pozwala."],
          [LOKIEC, 3, 10, null, "Pełne zgięcie i pełny wyprost łokcia."],
          [REKA, 3, 10, null, "Kilka razy dziennie, także bokiem."],
        ] },
      { n: "Faza 2 — Powrót ruchu (tyg. 6–8)", w: 3, s: 7,
        goals: "Ruch nadgarstka we wszystkich kierunkach\nObracanie dłoni w górę i w dół\nLekkie codzienne używanie ręki",
        intro: "Nadgarstek po gipsie jest sztywny, obolały i słaby, to normalne. Ćwicz krótko, ale często, kilka razy dziennie. Pomaga ciepło przez 5–10 minut przed ćwiczeniami.",
        rules: `${LEKARZ}
• 3–4 krótkie sesje dziennie, bez dociągania na siłę
• Uczucie mocnego ciągnięcia jest w porządku. Jeśli ból przekracza 3/10 albo nie mija w ciągu 30 minut, zmniejsz zakres
• Używaj ręki do lekkich rzeczy: mycie naczyń, ubieranie, klawiatura
• Po operacji noś ortezę poza ćwiczeniami tak długo, jak zalecił operator
• Blizna: po zagojeniu masuj ją 3× dziennie po ok. 3 minuty

🚫 NADAL NIE
• Bez podpierania się na dłoni
• Bez dźwigania i mocnego ściskania

⚠️ NAPISZ LUB ZADZWOŃ, gdy:
• Drętwieją palce, szczególnie w nocy
• Kciuk boli przy prostowaniu albo nagle przestał się prostować
• Ból i obrzęk rosną, a skóra zmienia kolor lub mocno się poci

KRYTERIA PRZEJŚCIA DO FAZY 3:
• Minęło co najmniej 8 tygodni od urazu (po operacji co najmniej 6)
• Zakres ruchu rośnie z tygodnia na tydzień
• Pełna pięść
• Ból ≤ 3/10 przy lekkich czynnościach`,
        ex: [
          [NADG, 3, 10, null, "Powoli, w górę i w dół z przytrzymaniem."],
          [PRON, 3, 10, null, "Łokieć przy boku, ruch robi przedramię."],
          [KREGI, 2, 10, null, "Małe kółka w obie strony, potem coraz większe."],
          [SLIZGI, 3, 10, null, null],
          [KCIUK, 3, 10, null, null],
          [PILECZKA, 3, 10, null, "Bardzo miękka piłka lub zwinięta skarpeta. Lekko, bez bólu."],
          [LOKIEC, 2, 10, null, null],
        ] },
      { n: "Faza 3 — Siła i pierwszy podpór (tyg. 9–12)", w: 4, s: 4,
        goals: "Siła nadgarstka i chwytu\nPełniejszy zakres ruchu\nPierwsze podpieranie się na dłoni",
        intro: "Teraz można dociągnąć ruch i dołożyć lekki ciężar. Uczymy też nadgarstek znowu przyjmować ciężar ciała, zaczynając od oparcia o stół.",
        rules: `• Wzmacnianie co drugi dzień, rozciąganie codziennie
• Ciężar taki, żeby po 10 powtórzeniach ręka była zmęczona, ale bez bólu
• Podpór: najpierw stół, potem ściana. Przy złamaniu wchodzącym do stawu dopiero po 10–12 tygodniach i za zgodą operatora
• Większy obrzęk lub mniejszy ruch następnego dnia: zmniejsz ciężar

🚫 Unikaj
• Pompek i podporu na podłodze
• Ciężkich zakupów w tej ręce
• Sportu kontaktowego do końca 12. tygodnia

KRYTERIA PRZEJŚCIA DO FAZY 4:
• Zakres ruchu zbliżony do drugiej ręki albo taki, jaki pozwala na codzienne czynności
• Podpór na stole z połową ciężaru ciała bez bólu
• Odkręcanie słoika i noszenie zakupów bez bólu
• Ból ≤ 3/10 po ćwiczeniach`,
        ex: [
          [RZGIN, 3, null, 30, "Ciągnięcie na spodzie przedramienia, bez ostrego bólu."],
          [RPROST, 3, null, 30, null],
          [WYPR, 3, 10, null, "Ciężar 0,5–1 kg, np. mała butelka wody."],
          [ZGIE, 3, 10, null, "Ciężar 0,5–1 kg."],
          [OPRON, 3, 10, null, "Lekki opór."],
          [OSUP, 3, 10, null, "Lekki opór."],
          [PILECZKA, 3, 12, null, "Twardsza piłka niż wcześniej."],
          [BLAT, 3, 5, 10, "Od ćwierci ciężaru w górę. Złamanie wchodzące do stawu: tylko za zgodą operatora."],
        ] },
      { n: "Faza 4 — Pełne obciążanie (tyg. 13–20)", w: 8, s: 3,
        goals: "Podpór na podłodze\nSiła chwytu jak w drugiej ręce\nPowrót do pracy fizycznej i sportu",
        intro: "Ostatni etap przygotowuje rękę do dźwigania, pracy fizycznej i sportu. Lekka sztywność przy końcu ruchu może się utrzymywać wiele miesięcy i nadal się poprawia.",
        rules: `ZASADY fazy 4:
• 3× w tygodniu, dzień przerwy
• Kolejność podporu: ściana → klęk podparty → plank → pompka
• Plank i pompki dopiero, gdy klęk podparty jest bez bólu
• Do sportu kontaktowego i pracy z dużym ciężarem po zgodzie lekarza

KRYTERIA zakończenia:
• Siła chwytu ok. 90% drugiej ręki (pomiar w gabinecie)
• Podpór całym ciężarem bez bólu
• Praca, dom i sport bez ograniczeń

KIEDY WRÓCIĆ DO FAZY 3 / NAPISAĆ DO FIZJOTERAPEUTY:
• Ból > 3/10 utrzymuje się dłużej niż 2 dni
• Nowe drętwienie palców
• Kciuk przestał się prostować

💡 Złamanie po zwykłym upadku z wysokości własnego ciała, szczególnie po 50. roku życia, to powód, żeby zapytać lekarza o badanie gęstości kości.`,
        ex: [
          [SCIANA, 3, 10, null, "Dłonie na ścianie: pierwszy etap podporu."],
          [WIOSLO, 3, 10, null, "Kontuzjowana ręka raz podpiera, raz wiosłuje."],
          [PLANK, 3, null, 20, "Na dłoniach. Zacznij z kolan na podłodze."],
          [POMPKA, 3, 8, null, "Zacznij od ściany lub blatu, potem niżej. Dopiero gdy plank jest bez bólu."],
          [WYPR, 3, 12, null, "Dokładaj ciężar co 1–2 tygodnie."],
          [ZGIE, 3, 12, null, null],
          [FARMER, 3, null, 40, "Trzyma siłę chwytu. Zacznij od lekkiej torby."],
        ] },
    ] },
]

// ── Kontrola ───────────────────────────────────────────────────────────────
const nazwy = [...new Set(PROTOKOLY.flatMap((p) => p.fazy.flatMap((f) => f.ex.map((e) => e[0]))))]
const nowe = new Set(NOWE.map((n) => n.name))
const E = new Map()
for (const e of ok(await sb.from("exercises").select("id,name,animated_gif_url,video_url,thumbnail_url").in("name", nazwy), "ćwiczenia")) { if (E.has(e.name)) throw new Error("Dubel nazwy: " + e.name); E.set(e.name, e) }
for (const n of nowe) if (E.has(n)) throw new Error("Nowe ćwiczenie już istnieje: " + n)
const brak = nazwy.filter((n) => !E.has(n) && !nowe.has(n)); if (brak.length) throw new Error("Brak w bazie: " + brak.join(", "))
const src = (n) => { const e = E.get(n); if (!e) return "NOWE"; const u = `${e.animated_gif_url ?? ""} ${e.video_url ?? ""}`; return /fizjofy|exercise-media\/(loops|posters)|exercise-media\/[0-9a-f]{8}-|vimeo/.test(u) ? "Twoje" : u.trim() ? "obce" : "bez filmu" }
const S = new Map(ok(await sb.from("supplements").select("id,name").ilike("name", "BICAPS%"), "suple").map((s) => [s.name, s.id]))
const ankieta = {}
for (const p of PROTOKOLY) {
  p.total = p.fazy.reduce((a, f) => a + f.w, 0)
  console.log(`\n${p.name} (${p.total} tyg.)`)
  for (const f of p.fazy) {
    if (new Set(f.ex.map((e) => e[0])).size !== f.ex.length) throw new Error("Dubel w fazie: " + f.n)
    console.log(`  ${f.n} — ${f.ex.length} ćw., Twoje: ${f.ex.filter((e) => src(e[0]) === "Twoje").length}`)
  }
  const u = [...new Set(p.fazy.flatMap((f) => f.ex.map((e) => e[0])))]
  for (const k of ["obce", "bez filmu", "NOWE"]) console.log(`  ${k}: ${u.filter((n) => src(n) === k).join(" · ")}`)
  console.log(`  razem ${u.length}, Twoje ${u.filter((n) => src(n) === "Twoje").length}`)
  for (const s of Object.keys(p.supl)) if (!S.has(s)) throw new Error("Brak suplementu: " + s)
  const a = ok(await sb.from("surveys").select("id").ilike("name", p.survey), p.survey); if (a.length !== 1) throw new Error("Ankieta: " + p.survey)
  ankieta[p.name] = a[0].id
  if (ok(await sb.from("rehabilitation_protocols").select("id").eq("name", p.name), "istniejący").length) throw new Error("Protokół już istnieje: " + p.name)
}
if (!process.argv.includes("--apply")) { console.log("\nPróba OK. Zapis: --apply"); process.exit(0) }
if (existsSync(LOG)) throw new Error("Istnieje log — najpierw --rollback")

const log = { protocols: [], templates: [], exercises: [] }
try {
  for (const n of NOWE) {
    const e = ok(await sb.from("exercises").insert({ ...n, practitioner_id: null, is_public: true, default_rest_seconds: 30, exercise_type: "standard" }).select("id,name").single(), n.name)
    log.exercises.push(e.id); E.set(e.name, e)
  }
  for (const p of PROTOKOLY) {
    const pid = ok(await sb.from("rehabilitation_protocols").insert({ practitioner_id: PRACT, name: p.name, description: p.description, indication: p.indication, total_weeks: p.total, body_part: p.body, is_public: false }).select("id").single(), p.name).id
    log.protocols.push(pid)
    for (const [i, f] of p.fazy.entries()) {
      const t = ok(await sb.from("program_templates").insert({ practitioner_id: PRACT, name: `${p.skrot} — F${i + 1}: ${f.n.replace(/^Faza \d+ — /, "")}`, body_part: p.body, duration_weeks: f.w, sessions_per_week: f.s, is_public: false }).select("id").single(), f.n)
      log.templates.push(t.id)
      ok(await sb.from("program_template_items").insert(f.ex.map(([n, sets, reps, sec, notes], k) => ({ template_id: t.id, exercise_id: E.get(n).id, order: k + 1, sets, reps, duration_seconds: sec, rest_seconds: 60, notes }))), "pozycje")
      const ph = ok(await sb.from("protocol_phases").insert({ protocol_id: pid, order: i + 1, name: f.n, goals: f.goals, duration_weeks: f.w, template_id: t.id, patient_intro: f.intro, rules: f.rules }).select("id").single(), "faza")
      if (i === 0 || i === p.fazy.length - 1) {
        ok(await sb.from("protocol_phase_content").insert({ phase_id: ph.id, content_id: null, survey_id: ankieta[p.name], order: 0 }), "ankieta faza")
        ok(await sb.from("program_template_surveys").insert({ template_id: t.id, survey_id: ankieta[p.name], schedule: "on_start", order: 1 }), "ankieta szablon")
      }
    }
    ok(await sb.from("protocol_supplements").insert(Object.entries(p.supl).map(([n, notes]) => ({ protocol_id: pid, supplement_id: S.get(n), notes }))), "suple")
  }
} catch (e) { await usun(log); throw e }
writeFileSync(LOG, JSON.stringify({ created_at: new Date().toISOString(), ...log }, null, 1))
console.log(`\n✓ ${log.protocols.length} protokoły, ${log.templates.length} szablonów, ${log.exercises.length} nowych ćwiczeń. Id: ${LOG}`)
