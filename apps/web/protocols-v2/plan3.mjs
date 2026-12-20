// Etap 3: każda ścieżka = 3 fazy (1. uspokojenie/aktywacja, 2. wzmocnienie i powrót do funkcji, 3. utrzymanie).
// Siłownia — osobne, opcjonalne szablony „rozszerzenie”.

const it = (name, sets, reps, notes, extra = {}) => ({ name, sets, reps, notes, ...extra })

// Faza utrzymania: 4–6 kluczowych ćwiczeń, 2× w tygodniu, ok. 12 tygodni (do powtarzania).
export const MAINTENANCE = [
  { match: "Impingement + Tendinopatia", items: ["Rotacja zewnętrzna z gumą (łokieć przy tułowiu)", "Wiosłowanie z gumą (Rowing)", "Ćwiczenie Y-T-W", "Wznos ramienia w przód z gumą", "Diagonale PNF z gumą — wzorzec D2 flexion"] },
  { match: "Niestabilność Barku", items: ["Oporowana rotacja zewnętrzna w odwiedzeniu 90°", "Rotacja wewnętrzna z gumą", "Pompka", "Wiosłowanie z gumą (Rowing)", "Propriocepcja barku"] },
  { match: "Zamrożony Bark", items: ["Rozciąganie kapsułki tylnej (Cross-body stretch)", "Rozciąganie rotacji wewnętrznej (ręka za plecami)", "Ślizganie po ścianie (unoszenie barku)", "Rotacja zewnętrzna z gumą (łokieć przy tułowiu)", "Wznos ramienia w przód z gumą"] },
  { match: "Ból Przedni Biodra", items: ["Copenhagen Plank (adduktory)", "Martwy ciąg jednonóż", "Lateral Band Walk", "Squat (pełny)", "Clamshell (małż) z gumą"] },
  { match: "Endoproteza Biodra", items: ["Mostek jednonóż", "Chód bokiem z gumą", "Step Up (10cm, bez bólu)", "Chair Stand (sit-to-stand)", "Spacer"] },
  { match: "Koksartroza", items: ["Chair Stand (sit-to-stand)", "Step Up 10cm (niski stopień)", "Odwodzenie biodra w staniu z gumą", "Mostek (Glute Bridge)", "Spacer"] },
  { match: "Tendinopatia Pośladkowa", items: ["Mostek jednonóż", "Odwodzenie biodra w staniu z gumą", "Romanian Deadlift jednonóż", "Lateral Band Walk", "Step Up 10cm (niski stopień)"] },
  { match: "Skolioza", items: ["Auto-elongacja w staniu", "Oddech rotacyjny Schroth (Rotational Breathing)", "Side Plank asymetryczny (Schroth)", "Bird-Dog", "Pallof Press z gumą"] },
  { match: "Ból Przedni Kolana", items: ["Step Down (eccentric)", "Squat (pełny)", "Chód bokiem z gumą", "Martwy ciąg jednonóż", "Most jednonożny (Single Leg Bridge)"] },
  { match: "Endoproteza Kolana", items: ["Chair Stand (sit-to-stand)", "Step Down (eccentric)", "Wykrok do przodu", "Single leg Balance", "Spacer"] },
  { match: "Gonartroza", items: ["Chair Stand (sit-to-stand)", "Wyprost kolana w staniu z gumą", "Step Up 10cm (niski stopień)", "Wykrok boczny", "Ćwiczenia aerobowe"] },
  { match: "Koślawe Kolana — Dorosły", items: ["Wall Squat z gumą (kolana na zewnątrz)", "Lateral Band Walk", "Wspięcie na palce — jednonóż (Single-Leg Calf Raise)", "Stanie na jednej nodze (równoważnia)", "Step Up (10cm, bez bólu)"] },
  { match: "Koślawe Kolana — Dziecko", items: ["Frog Jump (Skoki żaby)", "Skoki obunóż z kontrolowanym lądowaniem", "Stanie na jednej nodze (równoważnia)", "Lateral Band Walk", "Wall Squat z gumą (kolana na zewnątrz)"] },
  { match: "Łąkotka", items: ["Squat (pełny)", "Wykrok z gumą na kolanie", "Martwy ciąg jednonóż", "Single leg Balance", "Stopniowy powrót do biegania"] },
  { match: "Tendinopatia Rzepki", items: ["Wall sit (siedzenie przy ścianie)", "Ekscentryczny przysiad jednonóż", "Przysiad jednonóż", "Romanian Deadlift jednonóż", "Progresja skoków"] },
  { match: "Discektomia", items: ["McGill Curl-up (flexja bez zgięcia LS)", "Bird-Dog", "Side Plank", "HBC RDL — martwy ciąg z kijem na plecach", "Pallof Press z gumą"] },
  { match: "Dolny Skrzyżowany", items: ["Dead Bug z naciskiem na PPT", "Mostek jednonóż", "Hip Flexor Stretch pogłębiony (klęk)", "HBC RDL — martwy ciąg z kijem na plecach", "Pallof Press z gumą"] },
  { match: "Kręgozmyk", items: ["McGill Curl-up (flexja bez zgięcia LS)", "Bird-Dog", "Side Plank", "Mostek jednonóż", "Hip Hinge"] },
  { match: "Nieswoiste Bóle Kręgosłupa Lędźwiowego", items: ["Bird-Dog", "Side Plank", "HBC RDL — martwy ciąg z kijem na plecach", "Squat (przysiad)", "Spacer/Aktywność aerobowa"] },
  { match: "Rwa Kulszowa", items: ["Bird-Dog", "Side Plank", "Hip Hinge", "Dead Bug", "McKenzie Extension in Standing"] },
  { match: "Górny Skrzyżowany", items: ["Craniocervical Flexion (CCF) — protokół Jull", "Wall Angels", "Wiosłowanie z gumą (Rowing)", "Ściąganie drążka z gumą", "Rozciąganie mięśni piersiowych (Doorway Stretch)"] },
  { match: "Cervicogenny Ból Głowy", items: ["Craniocervical Flexion (CCF) — protokół Jull", "Wzmocnienie prostowników szyi (izometryczne)", "Wiosłowanie z gumą (Rowing)", "Wall Angels", "Mobilizacja piersiowa (Thoracic Extension)"] },
  { match: "Nieswoiste Bóle Szyi", items: ["Craniocervical Flexion (CCF) — protokół Jull", "Wiosłowanie z gumą (Rowing)", "Ściąganie drążka z gumą", "Wall Angels", "Mobilizacja rotacyjna szyi"] },
  { match: "Radikulopatia Szyjna", items: ["Craniocervical Flexion (CCF) — protokół Jull", "Wiosłowanie z gumą (Rowing)", "Ściąganie drążka z gumą", "ULNT1 Slider (nerw pośrodkowy)", "Wall Angels"] },
  { match: "Epikondyloza Boczna", items: ["Koncentryczno-ekscentryczny wyprost nadgarstka", "Pronacja / supinacja przedramienia", "Ściskanie piłki", "Wiosłowanie z gumą (Rowing)", "Spacer farmera (Farmer's Carry)"] },
  { match: "Epikondyloza Przyśrodkowa", items: ["Ekscentryczno-koncentryczne zgięcie nadgarstka", "Pronacja ekscentryczna przedramienia", "Ściskanie piłki", "Wiosłowanie z gumą (Rowing)", "Spacer farmera (Farmer's Carry)"] },
  { match: "Cieśnia Nadgarstka", items: ["Median Nerve Slider (ślizg nerwu pośrodkowego)", "Tendon Gliding (ślizgi ścięgien)", "Ściskanie piłki", "Oporowana supinacja przedramienia", "Opozycja kciuka"] },
  { match: "Tendinopatia de Quervain", items: ["Ekscentryczne odwodzenie kciuka z gumą", "Odchylenie promieniowe nadgarstka z hantlą", "Ściskanie piłki", "Opozycja kciuka"] },
  { match: "Fasciitis Plantaris", items: ["Wspięcie na palce — jednonóż (Single-Leg Calf Raise)", "Short Foot Exercise", "Rozciąganie łydki — soleus (z ugiętym kolanem)", "Single leg Balance", "Toe Splay (rozstawianie palców)"] },
  { match: "Niestabilność Stawu Skokowego", items: ["Balans jednonóż na niestabilnym podłożu", "Ewersja stopy z gumą oporową", "Wspięcie na palce — jednonóż (Single-Leg Calf Raise)", "Skoki obunóż z kontrolowanym lądowaniem", "Balans jednonóż z łapaniem piłki"] },
  { match: "Płaskostopie Dziecięce", items: ["Marble Pickup — zbieranie kulek palcami stopy", "Chodzenie na palcach (Toe Walking)", "Short Foot Exercise", "Balans jednonóż na niestabilnym podłożu", "Chodzenie po linii (Tandem Walk)"] },
  { match: "Płaskostopie Nabyte", items: ["Short Foot Exercise", "Wspięcie na palce — jednonóż (Single-Leg Calf Raise)", "Balans jednonóż na niestabilnym podłożu", "Odwodzenie biodra w leżeniu bokiem", "Mini Squat (ostrożnie — zakres do granicy bólu)"] },
  { match: "Shin Splints", items: ["Wspięcie na palce — jednonóż (Single-Leg Calf Raise)", "Eccentric Calf Lower na schodku", "Tibialis Anterior Strengthening (wzmocnienie piszczelowego przedniego)", "Romanian Deadlift jednonóż", "Single leg Balance"] },
  { match: "Tendinopatia Achillesa", items: ["Wspięcie na palce — jednonóż (Single-Leg Calf Raise)", "Ekscentryczne opuszczanie pięty — kolano proste (gastrocnemius)", "Skoki obunóż z kontrolowanym lądowaniem", "Stopniowy powrót do biegania"] },
]

export const MAINT_WEEKS = 12
export const MAINT_FREQ = (protocolName) => (/Dziecko|Dziecięce|Skolioza/.test(protocolName) ? 3 : 2)

export const MAINT_TEXT = {
  name: "Faza 3 — Utrzymanie",
  goals: "Utrzymanie siły i zakresu ruchu\nZapobieganie nawrotom\nSamodzielna aktywność na co dzień",
  patient_intro:
    "Najtrudniejsze za Tobą. Teraz krótki zestaw kluczowych ćwiczeń 2× w tygodniu (ok. 15–20 minut) utrzymuje to, co udało się odbudować. Badania pokazują, że regularne ćwiczenia po zakończeniu terapii wyraźnie zmniejszają ryzyko nawrotu.",
  rules:
    "ZASADY fazy utrzymania:\n• 2 sesje w tygodniu, w dowolne dni, plus codzienna aktywność (spacer, rower, pływanie)\n• Ćwiczenia mają być wymagające — gdy są łatwe, zwiększ opór gumy, liczbę powtórzeń lub dodaj plecak\n• Gorszy tydzień to nie porażka: wróć do ćwiczeń, gdy tylko możesz\n\nKIEDY WRÓCIĆ DO FAZY 2 / NAPISAĆ DO FIZJOTERAPEUTY:\n• Ból > 3/10 utrzymuje się dłużej niż 2 tygodnie\n• Objawy wracają mimo regularnych ćwiczeń\n• Planujesz nową, intensywną aktywność (np. start w zawodach)",
}

// Nowa ścieżka: przepuklina dysku lędźwiowego (NICE NG59, NASS 2020 radikulopatia, MDT).
export const NEW_PATHS = [
  {
    name: "Przepuklina Dysku Lędźwiowego (Z Rwą Lub Bez)",
    body_part: "Kręgosłup lędźwiowy",
    total_weeks: 20,
    indication: "Przepuklina / wypuklina krążka międzykręgowego L4–S1 potwierdzona w badaniu obrazowym lub podejrzewana klinicznie, z bólem korzeniowym (rwą) lub bez. Leczenie zachowawcze.",
    description:
      "Ścieżka oparta na wytycznych NICE NG59 (2016/2020) i NASS (2020) dla radikulopatii lędźwiowej oraz na zasadzie preferencji kierunkowej (MDT/McKenzie). Faza 1: uspokojenie i centralizacja objawów, nauka oddechu i napięcia brzucha. Faza 2: stabilizacja tułowia, wzorce zgięcia w biodrach, ślizgi nerwu kulszowego, stopniowy powrót do obciążeń. Faza 3: utrzymanie 2× w tygodniu. Większość przepuklin zmniejsza się samoistnie w ciągu miesięcy — rokowanie jest dobre. Pilna konsultacja przy objawach zespołu ogona końskiego lub narastającym niedowładzie.",
    phases: [
      {
        name: "Faza 1 — Uspokojenie i centralizacja (tyg. 0–3)",
        duration_weeks: 3,
        sessions_per_week: null,
        goals: "Zmniejszenie bólu nogi (centralizacja)\nOddech przeponowy i napięcie mięśni brzucha\nCodzienne chodzenie",
        patient_intro:
          "Przepuklina to częsta i zwykle przemijająca zmiana — u większości osób ból wyraźnie słabnie w ciągu 6–12 tygodni. Teraz szukamy pozycji i ruchów, które przesuwają ból z nogi w stronę kręgosłupa, i uspokajamy podrażniony nerw.",
        rules:
          "ZASADY fazy 1:\n• Ćwiczenie, po którym ból z nogi się cofa (centralizuje) — wykonuj kilka razy dziennie\n• Ćwiczenie, po którym ból schodzi niżej w nogę — przerwij i zgłoś\n• Chodź codziennie, kilka krótkich spacerów zamiast jednego długiego\n• Unikaj długiego siedzenia — wstawaj co 20–30 min\n\nKRYTERIA przejścia do fazy 2:\n• Ból nogi wyraźnie mniejszy lub tylko w plecach\n• Spacer 20 min bez nasilenia objawów\n• Ćwiczenia fazy 1 bez nasilania bólu nogi",
        items: [
          it("Ćwiczenia oddechowe przeponowe", 3, 8, "Leżenie na plecach, kolana ugięte. Wdech w dolne żebra „360°”, długi wydech."),
          it("90/90 Pozycja odciążająca", 2, null, "2–5 min, kilka razy dziennie, gdy ból się nasila.", { duration_seconds: 180 }),
          it("McKenzie Press-Up (Extension in Lying)", 3, 10, "Tylko jeśli ból nogi się cofa lub nie zmienia. Biodra zostają na podłodze, plecy rozluźnione."),
          it("Aktywacja TrA (Abdominal Bracing)", 3, 10, "Delikatne napięcie dolnej części brzucha, 10 s, oddychaj swobodnie."),
          it("Sciatic Nerve Slider (pozycja siedząca)", 2, 10, "Ruch płynny, bez rozciągania do bólu. Mrowienie nie może utrzymywać się po ćwiczeniu."),
          it("Spacer", 1, 1, "2–3 krótkie spacery dziennie po 10–15 min, tempo komfortowe."),
        ],
      },
      {
        name: "Faza 2 — Stabilizacja i powrót do obciążeń (tyg. 3–8)",
        duration_weeks: 5,
        sessions_per_week: 3,
        goals: "Wytrzymałość mięśni tułowia (McGill Big 3)\nBezpieczne zgięcie w biodrach przy podnoszeniu\nPełna ruchomość nerwu kulszowego\nPowrót do pracy i codziennych czynności",
        patient_intro:
          "Nerw jest spokojniejszy. Budujemy wytrzymałość mięśni, które stabilizują kręgosłup, i uczymy podnoszenia z bioder. Kręgosłup jest mocny — stopniowo przyzwyczajamy go do obciążeń.",
        rules:
          "ZASADY fazy 2:\n• Ból w trakcie ćwiczeń ≤ 3/10, bez nasilenia bólu nogi następnego dnia\n• Najpierw wytrzymałość (dłuższe utrzymania), potem siła\n• Podnoszenie: zgięcie w biodrach, plecy w neutralnej pozycji\n\nKRYTERIA przejścia do fazy 3:\n• Brak bólu nogi lub tylko okazjonalny\n• Plank boczny 30 s na stronę\n• Zgięcie w biodrach z obciążeniem (plecak) bez bólu\n• Powrót do pracy / codziennych czynności",
        items: [
          it("Bird-Dog", 3, 8, "Trzymaj 8–10 s, miednica nieruchomo."),
          it("McGill Curl-up (flexja bez zgięcia LS)", 3, 8, "Dłonie pod lędźwiami, unoś tylko głowę i barki, trzymaj 8–10 s."),
          it("Side Plank na kolanach", 3, null, "15–30 s na stronę, potem plank boczny pełny.", { duration_seconds: 20 }),
          it("Mostek (Glute Bridge)", 3, 12, "Wydech przy unoszeniu, bez przeprostu lędźwi."),
          it("Butelka na plecach – hip hinge", 3, 10, "Butelka leży na lędźwiach — nie może spaść. Uczy zgięcia w biodrach."),
          it("Sciatic Nerve Slider — progresja (pozycja leżąca)", 2, 10, "Bez nasilania mrowienia."),
          it("Dead Bug", 3, 8, "Lędźwie przy podłodze, powoli."),
        ],
      },
      {
        name: "Faza 3 — Utrzymanie",
        duration_weeks: 12,
        sessions_per_week: 2,
        goals: MAINT_TEXT.goals,
        patient_intro: MAINT_TEXT.patient_intro,
        rules: MAINT_TEXT.rules,
        items: [
          it("Bird-Dog", 3, 10, "Trzymaj 10 s."),
          it("Side Plank", 3, null, "30–45 s na stronę.", { duration_seconds: 30 }),
          it("HBC RDL — martwy ciąg z kijem na plecach", 3, 10, "Progresja: plecak z obciążeniem."),
          it("Squat (przysiad)", 3, 12, "Progresja: plecak, wolne opuszczanie."),
          it("Spacer/Aktywność aerobowa", 1, 1, "Min. 150 min tygodniowo umiarkowanej aktywności."),
        ],
      },
    ],
  },
]

// ─── Siłownia — opcjonalne rozszerzenie (osobne szablony, nie część ścieżek) ──
export const GYM_TEMPLATES = [
  {
    name: "Rozszerzenie siłownia — Kolano i biodro",
    body_part: "Kolano",
    description: "Opcjonalnie po fazie 2 lub równolegle z fazą utrzymania — dla pacjentów, którzy chodzą na siłownię. 2–3× w tygodniu, obciążenie RPE 7–8 (2–3 powtórzenia w zapasie).",
    items: [
      it("Przysiad ze sztangą z tyłu", 4, 6, "RPE 7–8. Zakres bez bólu, kolano nad stopą."),
      it("RDL (Romanian Deadlift)", 3, 8, "Sztanga lub hantle, plecy neutralne."),
      it("Leg press", 3, 10, "Pełny bezbólowy zakres, wolne opuszczanie."),
      it("Nordic Hamstring Curl (excentryczny)", 3, 5, "Jak najwolniej w dół."),
      it("Wspięcie na palce — jednonóż (Single-Leg Calf Raise)", 3, 12, "Z hantlem w ręce."),
    ],
  },
  {
    name: "Rozszerzenie siłownia — Kręgosłup",
    body_part: "Kręgosłup lędźwiowy",
    description: "Opcjonalnie w fazie utrzymania — progresja obciążeń dla osób trenujących na siłowni. 2× w tygodniu, RPE 7.",
    items: [
      it("RDL (Romanian Deadlift)", 4, 8, "Plecy neutralne, ruch z bioder."),
      it("Goblet Squat", 3, 10, "Kettlebell lub hantel przy klatce."),
      it("Spacer farmera (Farmer's Carry)", 3, null, "Ciężkie hantle/kettle, 30–40 m.", { duration_seconds: 40 }),
      it("Pallof Press z gumą", 3, 10, "Na wyciągu lub z mocną gumą."),
      it("Side Plank", 3, null, "45 s, progresja: z obciążeniem.", { duration_seconds: 45 }),
    ],
  },
  {
    name: "Rozszerzenie siłownia — Bark",
    body_part: "Bark",
    description: "Opcjonalnie w fazie utrzymania — dla osób trenujących na siłowni. 2× w tygodniu, zakres bez bólu.",
    items: [
      it("Overhead Press", 3, 8, "Hantle, zakres bez bólu, żebra w dół."),
      it("Wyciskanie nad głowę z podbiciem nóg", 3, 6, "Dynamicznie w górę, kontrolowane opuszczanie."),
      it("Prone Row z ER (bent-over)", 3, 10, "Hantle, łopatka w dół i do tyłu."),
      it("Oporowana rotacja zewnętrzna w odwiedzeniu 90°", 3, 12, "Wyciąg lub guma."),
      it("Pompka", 3, 10, "Pełna pompka, łopatki stabilne."),
    ],
  },
]

// Guide do nowej ścieżki (dopisywany do GUIDES w apply3).
export const NEW_GUIDES = [
  {
    match: "Przepuklina Dysku Lędźwiowego",
    region: "ledzwie",
    prom: "Oswestry — Niepełnosprawność kręgosłupa",
    pdfs: ["Rwa Kulszowa", "LBP"],
    about:
      "Przepuklina to przemieszczenie fragmentu krążka międzykręgowego, które może podrażniać korzeń nerwowy i dawać ból promieniujący do nogi (rwę). Brzmi groźnie, ale rokowanie jest dobre: u większości osób objawy wyraźnie słabną w ciągu 6–12 tygodni, a sama przepuklina często zmniejsza się z czasem. Operacja jest potrzebna u niewielu osób.",
    facts: [
      "Ruch i chodzenie przyspieszają powrót do zdrowia — leżenie w łóżku nie pomaga.",
      "Ból cofający się z nogi do pleców (centralizacja) to dobry znak.",
      "Drętwienie krocza, problemy z oddawaniem moczu lub narastające osłabienie nogi wymagają pilnej pomocy.",
    ],
  },
]
