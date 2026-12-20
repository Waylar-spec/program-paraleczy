// Przebudowa protokołów v2: zamiany ćwiczeń „siłownianych” na domowe / z gumą,
// częstotliwość faz, nowe protokoły ACL.

const it = (name, sets, reps, notes, extra = {}) => ({ name, sets, reps, notes, ...extra })
const hold = (name, sets, seconds, notes) => ({ name, sets, reps: null, duration_seconds: seconds, notes })

// ─── Zamiany ćwiczeń w istniejących szablonach faz ────────────────────────────
// `to` może być funkcją (protokół → nazwa), gdy zamiennik zależy od okolicy ciała.
const isSpine = (p) => /Kręgosłup|Całe ciało/.test(p.body_part ?? "")
export const SWAPS = [
  {
    from: "Leg press",
    to: () => "Wyprost kolana w staniu z gumą",
    notes: "Guma zaczepiona za kolanem (o nogę stołu lub drzwi). Prostuj kolano do końca, kolano nad środkiem stopy. Zakres bez bólu.",
  },
  {
    from: "Goblet Squat",
    to: () => "Squat (przysiad)",
    notes: "Ciężar ciała. Progresja: plecak z książkami lub butelkami wody, wolne opuszczanie (3 s) i pauza na dole.",
  },
  {
    from: "RDL (Romanian Deadlift)",
    to: (p) => (isSpine(p) ? "HBC RDL — martwy ciąg z kijem na plecach" : "Martwy ciąg jednonóż"),
    notes: (p) =>
      isSpine(p)
        ? "Kij (np. od szczotki) wzdłuż pleców: dotyka głowy, łopatek i kości krzyżowej. Biodra w tył, plecy proste. Progresja: plecak z obciążeniem."
        : "Bez sprzętu, ręką możesz lekko trzymać się ściany. Biodro w tył, miednica równo. Progresja: butelka wody lub plecak w ręce.",
  },
  {
    from: "Overhead Press",
    to: (p) => (p.body_part === "Bark" ? "Wznos ramienia w przód z gumą" : "Ściąganie drążka z gumą"),
    notes: (p) =>
      p.body_part === "Bark"
        ? "Guma pod stopą lub zaczepiona nisko. Unoś prostą rękę w przód do wysokości bez bólu, łopatka ściągnięta w dół. Wolne opuszczanie."
        : "Guma zaczepiona wysoko (np. o drzwi). Ściągaj łokcie w dół do żeber, łopatki w dół i do siebie, bez unoszenia barków.",
  },
  {
    from: "Spacer farmera (Farmer's Carry)",
    to: (p, phaseNames) => {
      if (/Łokieć|Ręka/.test(p.body_part ?? "")) return "Spacer farmera (Farmer's Carry)"
      if (p.body_part === "Bark" || /Kręgosłup szyjny|Kręgosłup piersiowy/.test(p.body_part ?? ""))
        return phaseNames.includes("Wiosłowanie z gumą (Rowing)") ? "Retrakcje łopatki z gumą" : "Wiosłowanie z gumą (Rowing)"
      return phaseNames.includes("Pallof Press z gumą") ? "Skręt z gumą w staniu" : "Pallof Press z gumą"
    },
    notes: (p) =>
      /Łokieć|Ręka/.test(p.body_part ?? "")
        ? "W domu: dwie torby z zakupami lub butelkami wody (zacznij od 2–3 kg w ręce). Mocny chwyt, łokcie proste, 30–40 s marszu."
        : null,
  },
  {
    from: "Stationary Bike (niski opór)",
    to: () => "Chair Stand (sit-to-stand)",
    notes: "Krzesło bez podłokietników. Wstań bez pomocy rąk, usiądź powoli (3 s). Gdy łatwe — niższe krzesło lub plecak.",
  },
  {
    from: "Plyometria barku (rzuty piłką lekarską z rotacją)",
    to: () => "Pompka",
    notes: "Progresja: pompka o ścianę → o blat → na kolanach → klasyczna. Łopatki stabilne, bez bólu barku. Tempo dynamiczne w górę.",
  },
  {
    from: "Odchylenie promieniowe nadgarstka z hantlą",
    to: () => "Odchylenie promieniowe nadgarstka z hantlą",
    notes: "Zamiast hantli: butelka wody 0,5 l (później 1 l) albo młotek trzymany za trzonek. Wolne opuszczanie 3 s.",
  },
  {
    from: "Squat (pełny)",
    to: () => "Squat (pełny)",
    notes: "Ciężar ciała, pełny zakres bez bólu. Progresja: plecak z obciążeniem, wolne opuszczanie 3 s, pauza 2 s na dole.",
  },
]

// Podmiany w tekstach faz (zasady, cele) — dotyczą wzmianek o sprzęcie siłownianym.
export const TEXT_REPLACEMENTS = [
  [/Leg press: zakres TYLKO 0–60°[^\n]*/g, "Wyprost kolana z gumą i przysiady: zakres do ok. 60° zgięcia — nie przekraczaj"],
  [/leg press/gi, "wyprost kolana z gumą"],
  [/goblet squat/gi, "przysiad z plecakiem"],
  [/\bRDL\b/g, "martwy ciąg jednonóż"],
  [/Overhead Press/g, "wznosy ramion z gumą"],
  [/rower(?:ze)? stacjonarn\w*/gi, "wstawanie z krzesła"],
  [/sztang\w*/gi, "plecak z obciążeniem"],
  [/hantl\w*/gi, "butelka wody"],
]

// Dodatkowe ćwiczenia domowe w końcowych fazach (gdy ich brak).
export const ADDITIONS = [
  { protocol: "Ból Przedni Kolana", phase: 3, items: [it("Step Down (eccentric)", 3, 10, "Zejście ze stopnia 10–20 cm w 3 s, kolano nad środkiem stopy, miednica równo."), it("Chód bokiem z gumą", 3, 12, "Miniband nad kolanami lub przy kostkach, 12 kroków w każdą stronę, lekko ugięte kolana.")] },
  { protocol: "Łąkotka", phase: 3, items: [it("Wykrok z gumą na kolanie", 3, 10, "Guma ciągnie kolano do środka — Ty utrzymujesz je nad stopą. 10 na nogę.")] },
  { protocol: "Gonartroza", phase: 3, items: [it("Chair Stand (sit-to-stand)", 3, 10, "Wstawanie z krzesła bez rąk, siadanie w 3 s. Progresja: niższe krzesło, plecak."), it("Wyprost kolana w staniu z gumą", 3, 15, "Guma za kolanem zaczepiona o nogę stołu. Prostuj kolano do końca.")] },
  { protocol: "Endoproteza Kolana", phase: 4, items: [it("Step Down (eccentric)", 3, 10, "Zejście ze stopnia 10 cm w 3 s, trzymaj się poręczy. Kolano nad stopą."), it("Chair Stand (sit-to-stand)", 3, 10, "Bez pomocy rąk, siadanie w 3 s.")] },
  { protocol: "Endoproteza Biodra", phase: 4, items: [it("Chód bokiem z gumą", 3, 12, "Miniband nad kolanami, małe kroki, tułów prosto."), it("Mostek jednonóż", 3, 10, "Miednica równo, 2 s w górze.")] },
  { protocol: "Dolny Skrzyżowany", phase: 3, items: [it("Mostek jednonóż", 3, 10, "Miednica równo, pośladek pracuje, nie lędźwie.")] },
]

// Częstotliwość: null = codziennie. Domyślnie: faza 1 codziennie, kolejne 3× w tygodniu.
export const FREQUENCY_DEFAULT = (phaseOrder) => (phaseOrder === 1 ? null : 3)
export const FREQUENCY_OVERRIDES = [
  { protocol: "Zamrożony Bark", all: null },
  { protocol: "Skolioza", all: 5 },
  { protocol: "Płaskostopie Dziecięce", all: 5 },
  { protocol: "Koślawe Kolana — Dziecko", all: 5 },
  { protocol: "Rwa Kulszowa", phases: { 2: null } },
  { protocol: "Radikulopatia Szyjna", phases: { 2: null } },
  { protocol: "Cieśnia Nadgarstka", phases: { 2: null } },
  { protocol: "Endoproteza Kolana", phases: { 2: null } },
  { protocol: "Endoproteza Biodra", phases: { 2: null } },
  { protocol: "Discektomia", phases: { 2: 5 } },
  { protocol: "Tendinopatia Achillesa", phases: { 2: null } },
]

// ─── Nowe protokoły ACL ──────────────────────────────────────────────────────
export const NEW_PROTOCOLS = [
  {
    name: "Po Rekonstrukcji ACL — Protokół Kryterialny",
    body_part: "Kolano",
    total_weeks: 40,
    indication: "Stan po rekonstrukcji więzadła krzyżowego przedniego (przeszczep BTB, ST/G lub QT), z izolowaną rekonstrukcją lub z meniscektomią częściową.",
    description:
      "Protokół oparty na kryteriach, nie tylko na czasie — wg Aspetar Clinical Practice Guideline (Kotsifaki i wsp., BJSM 2023) i Melbourne ACL Rehabilitation Guide 2.0 (Cooper i Hughes, 2018). Przejście do kolejnej fazy po spełnieniu kryteriów podanych w zasadach fazy. Ćwiczenia domowe z gumą; testy siły i skoków (LSI) wykonuje fizjoterapeuta w gabinecie. Po szyciu łąkotki lub rekonstrukcji wielowięzadłowej — modyfikacje wg zaleceń chirurga (zwykle ograniczenie zgięcia > 90° i obciążania w zgięciu przez 4–6 tyg.).",
    phases: [
      {
        name: "Faza 1 — Ochrona i powrót wyprostu (tyg. 0–2)",
        duration_weeks: 2,
        goals: "Pełny wyprost kolana (0°)\nKontrola obrzęku\nAktywacja czworogłowego bez „opóźnienia wyprostu”\nChód bez kul",
        patient_intro:
          "Najważniejsze teraz: wyprostować kolano do końca i obudzić mięsień czworogłowy. Ćwicz krótko, ale kilka razy dziennie. Po ćwiczeniach chłodzenie i noga w górze.",
        rules:
          "ZASADY fazy 1:\n• Nie podkładaj nic pod kolano w leżeniu — tylko pod piętę\n• Chłodzenie 15–20 min po ćwiczeniach\n• Kule odstawiaj, gdy chód jest bez utykania\n• Przeszczep ST/G: bez oporowanego zginania kolana do 6. tygodnia\n\nKRYTERIA przejścia do fazy 2:\n• Pełny wyprost (jak druga noga)\n• Zgięcie ≥ 90°\n• Uniesienie prostej nogi (SLR) bez opadania kolana\n• Obrzęk niewielki (test „przesunięcia” ≤ 1+)\n• Chód bez kul i bez utykania",
        sessions_per_week: null,
        items: [
          hold("Heel prop", 3, 300, "Pięta na zwiniętym ręczniku, kolano „wisi”. 5 min, 3–4× dziennie. Możesz lekko docisnąć udo ręką."),
          it("Quad Set (izometria czworogłowego)", 3, 10, "Dociśnij kolano do podłoża, rzepka „podjeżdża” w górę. Trzymaj 5 s."),
          it("Straight Leg Raise (SLR)", 3, 10, "Najpierw napnij udo (kolano proste), dopiero potem unieś nogę na 30 cm. Gdy kolano się ugina — wróć do Quad Set."),
          it("Heel slides z calf raise", 3, 15, "Przesuwaj piętę do pośladka do granicy komfortu. Cel: 90° w 2. tygodniu."),
          it("Pompowanie stawu skokowego (Ankle Pumps)", 3, 20, "Co godzinę w ciągu dnia — profilaktyka zakrzepicy i obrzęku."),
          it("Mostek (Glute Bridge)", 3, 10, "Obie nogi, zakres bez bólu."),
        ],
      },
      {
        name: "Faza 2 — Wczesne wzmocnienie i kontrola (tyg. 2–6)",
        duration_weeks: 4,
        goals: "Zgięcie ≥ 120°\nSymetryczny chód i wchodzenie po schodach\nKontrola kolana nad stopą w ćwiczeniach na jednej nodze",
        patient_intro:
          "Kolano jest już spokojniejsze. Teraz budujemy siłę w zamkniętym łańcuchu (stopa na podłożu) i uczymy kolano stabilnej pracy na jednej nodze.",
        rules:
          "ZASADY fazy 2:\n• Ból w trakcie ćwiczeń ≤ 3/10, obrzęk nie narasta następnego dnia\n• Kolano zawsze nad środkiem stopy\n• Wyprost kolana z gumą w siadzie (łańcuch otwarty) od 4. tyg. tylko w zakresie 90–45°\n\nKRYTERIA przejścia do fazy 3:\n• Zgięcie ≥ 120°, pełny wyprost\n• Brak obrzęku po ćwiczeniach\n• Przysiad jednonóż do 60° bez koślawienia kolana (10 powt.)\n• Zejście ze stopnia 20 cm z dobrą kontrolą",
        sessions_per_week: 5,
        items: [
          it("Terminal Knee Extension (TKE) z gumą", 3, 15, "Guma za kolanem, prostuj kolano do końca i trzymaj 2 s."),
          it("Mini Squat (ostrożnie — zakres do granicy bólu)", 3, 12, "Do ok. 60°, ciężar równo na obu nogach."),
          it("Wall sit (siedzenie przy ścianie)", 3, null, "30–45 s, kąt w kolanach do 60–70°.", { duration_seconds: 40 }),
          it("Step Up (10cm, bez bólu)", 3, 10, "Stopień 10 → 15 cm. Wejście operowaną nogą, kolano nad stopą."),
          it("Single leg Balance", 3, null, "30 s na operowanej nodze, kolano lekko ugięte. Progresja: oczy zamknięte.", { duration_seconds: 30 }),
          it("Calf Raise", 3, 15, "Obie nogi → stopniowo więcej ciężaru na operowaną."),
          it("Clamshell (małż) z gumą", 3, 15, "Miniband nad kolanami."),
          it("Mostek jednonóż", 3, 10, "Przeszczep ST/G: od 6. tygodnia."),
        ],
      },
      {
        name: "Faza 3 — Siła i kontrola nerwowo-mięśniowa (tyg. 6–12)",
        duration_weeks: 6,
        goals: "Siła czworogłowego ≥ 70% drugiej nogi (LSI)\nKontrola kolana w przysiadzie i wykroku na jednej nodze\nPrzygotowanie do biegu",
        patient_intro:
          "To najważniejszy etap budowania siły. Ćwiczenia są cięższe i wolniejsze — powinny być wymagające na ostatnich powtórzeniach. Ból po treningu nie powinien utrzymywać się do następnego dnia.",
        rules:
          "ZASADY fazy 3:\n• Ostatnie 2–3 powtórzenia serii mają być trudne (siła rośnie tylko pod wymagającym obciążeniem)\n• Obciążenie zwiększaj plecakiem, wolniejszym tempem lub mocniejszą gumą\n• Wyprost kolana z gumą w siadzie: od 12. tyg. pełny zakres\n\nKRYTERIA rozpoczęcia biegu (faza 4):\n• Min. 12 tyg. po operacji\n• Siła czworogłowego (LSI) ≥ 70–80% (test w gabinecie)\n• 10 przysiadów jednonóż do 60° bez koślawienia\n• Brak obrzęku, ból ≤ 2/10\n• Pełny zakres ruchu",
        sessions_per_week: 3,
        items: [
          it("Squat (przysiad)", 4, 10, "Pełny zakres bez bólu. Progresja: plecak z obciążeniem, tempo 3 s w dół."),
          it("Step Down (eccentric)", 3, 10, "Stopień 15–20 cm, opuszczanie 3 s, miednica równo."),
          it("Wykrok z gumą na kolanie", 3, 10, "Guma ciągnie kolano do środka — utrzymaj je nad stopą. 10 na nogę."),
          it("Martwy ciąg jednonóż", 3, 10, "Progresja: plecak lub butelka wody w ręce."),
          it("Wyprost kolana w staniu z gumą", 3, 15, "Pełny wyprost, 2 s w końcowej pozycji."),
          it("Nordic Hamstring Curl (excentryczny)", 3, 5, "Stopy zablokowane pod kanapą, opadaj jak najwolniej. Przeszczep ST/G: od 10–12 tyg., za zgodą fizjoterapeuty."),
          it("Chód bokiem z gumą", 3, 12, "Miniband przy kostkach, lekki półprzysiad."),
          it("Wspięcie na palce — jednonóż (Single-Leg Calf Raise)", 3, 15, "Na stopniu, pełny zakres."),
          it("Balans jednonóż na niestabilnym podłożu", 3, null, "Poduszka lub złożony koc, 30–45 s.", { duration_seconds: 40 }),
        ],
      },
      {
        name: "Faza 4 — Bieganie i plyometria (tyg. 12–20)",
        duration_weeks: 8,
        goals: "Bieg ciągły 20–30 min bez obrzęku\nLądowanie z kontrolą na obu i jednej nodze\nSiła czworogłowego ≥ 80–90% (LSI)",
        patient_intro:
          "Wracasz do biegania i skoków. Dawkuj je jak lek: stopniowo i z obserwacją kolana następnego dnia. Ćwiczenia siłowe nadal są podstawą — nie rezygnuj z nich.",
        rules:
          "ZASADY fazy 4:\n• Bieg: program marsz–trucht, co 2. dzień; zwiększaj tylko, gdy kolano następnego dnia jest spokojne\n• Skoki: najpierw obunóż, potem z jednej na dwie, na końcu jednonóż\n• Lądowanie miękkie, kolano nad stopą\n• Dalej 2 sesje siłowe w tygodniu\n\nKRYTERIA przejścia do fazy 5:\n• Siła czworogłowego i zginaczy (LSI) ≥ 90%\n• Testy skoków (4 testy hop) ≥ 90% drugiej nogi\n• Bieg 30 min bez dolegliwości\n• ACL-RSI ≥ ok. 60 pkt",
        sessions_per_week: 3,
        items: [
          it("Stopniowy powrót do biegania", 1, 1, "Tydz. 1: 10× (1 min truchtu / 1 min marszu) → co tydzień dłuższe odcinki truchtu, aż do 20–30 min ciągłego biegu."),
          it("Skoki obunóż z kontrolowanym lądowaniem", 3, 8, "Ląduj cicho, kolana nad stopami, zatrzymaj się na 2 s."),
          it("Progresja skoków", 3, 8, "Z dwóch na jedną → jednonóż w miejscu → w przód → w bok. Tylko przy dobrej kontroli kolana."),
          it("Przysiad z wyskokiem", 3, 6, "Miękkie lądowanie, pauza po każdym powtórzeniu."),
          it("Przysiad jednonóż", 3, 8, "Do krzesła lub kanapy, kolano nad stopą."),
          it("Nordic Hamstring Curl (excentryczny)", 3, 6, "Jak najwolniej w dół."),
          it("Wykrok boczny", 3, 10, "10 na stronę, kontrola kolana."),
          it("Martwy ciąg jednonóż", 3, 10, "Z obciążeniem (plecak)."),
        ],
      },
      {
        name: "Faza 5 — Powrót do sportu (tyg. 20–40+)",
        duration_weeks: 20,
        goals: "Zmiany kierunku i zwody z kontrolą\nTrening sportowy bez ograniczeń\nSpełnione kryteria powrotu do sportu",
        patient_intro:
          "Ostatnia prosta: zmiany kierunku, zwody i trening specyficzny dla Twojego sportu. Pełny powrót do gry dopiero po spełnieniu kryteriów — najwcześniej 9 miesięcy po operacji.",
        rules:
          "ZASADY fazy 5:\n• Zmiany kierunku: najpierw zaplanowane, potem reaktywne (na sygnał)\n• Program prewencyjny (np. FIFA 11+) 2–3× w tygodniu na stałe\n\nKRYTERIA powrotu do sportu:\n• Min. 9 miesięcy po operacji (każdy miesiąc zwłoki do 9. m-ca zmniejsza ryzyko ponownego urazu)\n• LSI siły i testów skoków ≥ 90%\n• Brak obrzęku, pełny zakres ruchu\n• ACL-RSI ≥ 65 pkt\n• Ukończony trening z drużyną bez ograniczeń",
        sessions_per_week: 3,
        items: [
          it("Bieg z zmianami kierunku", 4, 6, "Slalom, zmiany kierunku 45° → 90°. Najpierw w zaplanowanej kolejności, potem na sygnał."),
          it("Wykroki dookoła zegara", 3, 8, "Pełny „zegar” na każdą nogę, kontrola kolana."),
          it("Progresja skoków", 4, 6, "Skoki jednonóż w przód, w bok i po skosie z zatrzymaniem lądowania."),
          it("Przysiad jednonóż", 3, 10, "Pełny zakres, z obciążeniem."),
          it("Nordic Hamstring Curl (excentryczny)", 2, 8, "Na stałe w programie — prewencja urazów."),
          it("Balans jednonóż z łapaniem piłki", 3, 10, "Łap piłkę rzucaną z różnych stron, kolano lekko ugięte."),
        ],
      },
    ],
  },
  {
    name: "ACL — Leczenie Zachowawcze (Bez Operacji)",
    body_part: "Kolano",
    total_weeks: 26,
    indication: "Zerwanie ACL leczone zachowawczo lub w okresie przed decyzją o operacji (strategia „najpierw rehabilitacja” wg KANON).",
    description:
      "Protokół rehabilitacji bez rekonstrukcji, oparty na badaniu KANON (Frobell i wsp., NEJM 2010; BMJ 2013) i wytycznych Delaware-Oslo. Celem jest dynamiczna stabilność kolana. Jeśli mimo rehabilitacji występują epizody „uciekania” kolana albo pacjent planuje sporty z częstymi zmianami kierunku na wysokim poziomie — rozważ konsultację w sprawie rekonstrukcji. Przy towarzyszącym uszkodzeniu łąkotki (zablokowanie kolana) — pilna konsultacja ortopedyczna.",
    phases: [
      {
        name: "Faza 1 — Wyciszenie kolana i ruch (tyg. 0–2)",
        duration_weeks: 2,
        goals: "Pełny wyprost i zgięcie ≥ 120°\nZmniejszenie obrzęku\nAktywacja czworogłowego\nChód bez kul",
        patient_intro:
          "Po urazie kolano jest obrzęknięte i „nie słucha”. Teraz przywracamy ruch i aktywujemy mięśnie. Obciążaj nogę w granicach bólu.",
        rules:
          "ZASADY fazy 1:\n• Chłodzenie i uniesienie nogi po ćwiczeniach\n• Kule tylko, jeśli chód bez nich jest bolesny\n\nKRYTERIA przejścia do fazy 2:\n• Pełny wyprost, zgięcie ≥ 120°\n• SLR bez opadania kolana\n• Obrzęk niewielki\n• Chód bez utykania",
        sessions_per_week: null,
        items: [
          hold("Heel prop", 3, 300, "Pięta na ręczniku, kolano swobodnie się prostuje. 3× dziennie."),
          it("Quad Set (izometria czworogłowego)", 3, 10, "Trzymaj 5 s."),
          it("Straight Leg Raise (SLR)", 3, 10, "Kolano proste przez cały ruch."),
          it("Heel slides z calf raise", 3, 15, "Do granicy komfortu."),
          it("Mostek (Glute Bridge)", 3, 12, "Obie nogi."),
          it("Pompowanie stawu skokowego (Ankle Pumps)", 3, 20, "Kilka razy dziennie."),
        ],
      },
      {
        name: "Faza 2 — Siła i stabilność (tyg. 2–8)",
        duration_weeks: 6,
        goals: "Siła czworogłowego ≥ 70% drugiej nogi\nStabilne kolano w ćwiczeniach na jednej nodze\nBrak epizodów „uciekania” kolana w codziennych czynnościach",
        patient_intro:
          "Mięśnie przejmują rolę zerwanego więzadła. Im silniejsze udo, biodro i łydka, tym stabilniejsze kolano.",
        rules:
          "ZASADY fazy 2:\n• Ostatnie powtórzenia serii mają być wymagające\n• Kolano nad środkiem stopy w każdym ćwiczeniu\n• Notuj epizody „uciekania” kolana\n\nKRYTERIA przejścia do fazy 3:\n• Brak obrzęku po ćwiczeniach\n• 10 przysiadów jednonóż do 60° z dobrą kontrolą\n• Brak epizodów niestabilności w codziennych czynnościach",
        sessions_per_week: 3,
        items: [
          it("Terminal Knee Extension (TKE) z gumą", 3, 15, "2 s w pełnym wyproście."),
          it("Squat (przysiad)", 3, 12, "Progresja: plecak."),
          it("Step Up (10cm, bez bólu)", 3, 10, "Stopień 15–20 cm."),
          it("Step Down (eccentric)", 3, 10, "Opuszczanie 3 s."),
          it("Martwy ciąg jednonóż", 3, 10, "Ręka może dotykać ściany."),
          it("Mostek jednonóż", 3, 10, "2 s w górze."),
          it("Chód bokiem z gumą", 3, 12, "Miniband przy kostkach."),
          it("Single leg Balance", 3, null, "30–45 s, progresja: oczy zamknięte.", { duration_seconds: 40 }),
        ],
      },
      {
        name: "Faza 3 — Kontrola dynamiczna i bieg (tyg. 8–16)",
        duration_weeks: 8,
        goals: "Bieg ciągły 20 min bez dolegliwości\nKontrolowane lądowanie\nTesty skoków ≥ 80% drugiej nogi",
        patient_intro:
          "Kolano jest silniejsze — uczymy je reagować szybko: równowaga z zaburzeniami, skoki i bieg.",
        rules:
          "ZASADY fazy 3:\n• Bieg co 2. dzień, progresja tylko przy spokojnym kolanie następnego dnia\n• Skoki: obunóż → jednonóż, zawsze z cichym lądowaniem\n• Epizod „uciekania” kolana = cofnij się o krok i skonsultuj z fizjoterapeutą\n\nKRYTERIA przejścia do fazy 4:\n• LSI siły i skoków ≥ 90% (test w gabinecie)\n• Bieg 20–30 min bez dolegliwości\n• Brak epizodów niestabilności",
        sessions_per_week: 3,
        items: [
          it("Stopniowy powrót do biegania", 1, 1, "Marsz–trucht, co 2. dzień, aż do 20–30 min ciągłego biegu."),
          it("Skoki obunóż z kontrolowanym lądowaniem", 3, 8, "Pauza 2 s po wylądowaniu."),
          it("Progresja skoków", 3, 8, "Z dwóch na jedną → jednonóż."),
          it("Wykrok z gumą na kolanie", 3, 10, "Utrzymaj kolano nad stopą mimo gumy."),
          it("Balans jednonóż na niestabilnym podłożu", 3, null, "Poduszka, 40 s.", { duration_seconds: 40 }),
          it("Nordic Hamstring Curl (excentryczny)", 3, 5, "Zginacze kolana chronią ACL — ważne ćwiczenie."),
          it("Przysiad jednonóż", 3, 8, "Do krzesła."),
        ],
      },
      {
        name: "Faza 4 — Powrót do aktywności i decyzja (tyg. 16–26)",
        duration_weeks: 10,
        goals: "Powrót do wybranej aktywności\nOcena: stabilne kolano czy wskazania do rekonstrukcji\nProgram prewencyjny na stałe",
        patient_intro:
          "Wracasz do swojej aktywności. Razem z fizjoterapeutą ocenisz, czy kolano jest stabilne na tyle, by obyć się bez operacji.",
        rules:
          "ZASADY fazy 4:\n• Sporty z częstymi zmianami kierunku (piłka nożna, koszykówka, narty) dopiero po spełnieniu kryteriów\n• Program prewencyjny 2–3× w tygodniu na stałe\n\nKRYTERIA powrotu do sportu:\n• LSI siły i skoków ≥ 90%\n• Brak epizodów niestabilności\n• ACL-RSI ≥ 65 pkt\n\nWSKAZANIA do konsultacji w sprawie rekonstrukcji:\n• Powtarzające się „uciekanie” kolana mimo rehabilitacji\n• Dodatkowe uszkodzenie łąkotki z objawami mechanicznymi",
        sessions_per_week: 3,
        items: [
          it("Bieg z zmianami kierunku", 4, 6, "Najpierw zaplanowane zmiany kierunku, potem na sygnał."),
          it("Wykroki dookoła zegara", 3, 8, "Na każdą nogę."),
          it("Progresja skoków", 3, 8, "Jednonóż w przód, bok, po skosie."),
          it("Nordic Hamstring Curl (excentryczny)", 2, 8, "Na stałe."),
          it("Balans jednonóż z łapaniem piłki", 3, 10, "Różne kierunki rzutu."),
          it("Przysiad jednonóż", 3, 10, "Pełny zakres."),
        ],
      },
    ],
  },
]
