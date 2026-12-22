// Treści przewodników pacjenta (PDF) + przypisanie ankiet i istniejących materiałów do protokołów.
// Klucz `match` = fragment nazwy protokołu w bazie (rehabilitation_protocols.name).
// `prom` = klucz z surveys.mjs albo dokładna nazwa istniejącej ankiety.

export const REGION = {
  bark: {
    redFlags: [
      "nagły, silny ból po urazie z niemożnością uniesienia ręki",
      "zniekształcenie barku po upadku lub uczucie „wyskoczenia” stawu",
      "gorączka, zaczerwieniony i gorący bark",
      "ból barku z dusznością, bólem w klatce piersiowej lub potami",
      "narastające drętwienie lub osłabienie ręki",
    ],
  },
  biodro: {
    redFlags: [
      "nagła niemożność obciążenia nogi po upadku",
      "gorączka, zaczerwienienie lub wyciek z rany pooperacyjnej",
      "obrzęk, ból i ocieplenie łydki (ryzyko zakrzepicy)",
      "ból biodra w nocy niezależny od pozycji, z utratą masy ciała",
    ],
  },
  kolano: {
    redFlags: [
      "nagły duży obrzęk kolana w ciągu kilku godzin po urazie",
      "kolano zablokowane — nie da się go wyprostować",
      "gorączka, zaczerwienione i gorące kolano lub wyciek z rany",
      "obrzęk, ból i ocieplenie łydki (ryzyko zakrzepicy)",
      "częste „uciekanie” kolana mimo ćwiczeń",
    ],
  },
  ledzwie: {
    redFlags: [
      "drętwienie w okolicy krocza lub pośladków („strefa siodła”)",
      "problemy z oddawaniem moczu lub kontrolą stolca",
      "narastające osłabienie nogi (np. opadanie stopy)",
      "gorączka, niezamierzona utrata masy ciała, nowotwór w wywiadzie",
      "silny ból w nocy niezależny od pozycji",
    ],
  },
  szyja: {
    redFlags: [
      "zawroty głowy, podwójne widzenie, zaburzenia mowy lub połykania",
      "narastające osłabienie lub drętwienie obu rąk, chwiejny chód",
      "nagły, „najgorszy w życiu” ból głowy",
      "gorączka ze sztywnością karku",
      "ból po urazie (wypadek, upadek) bez wcześniejszej diagnostyki",
    ],
  },
  reka: {
    redFlags: [
      "stałe drętwienie palców lub zanik mięśni kłębu kciuka",
      "nagła utrata siły chwytu",
      "zaczerwienienie, ocieplenie i obrzęk stawu z gorączką",
      "ból po upadku na rękę z obrzękiem nadgarstka (możliwe złamanie)",
    ],
  },
  stopa: {
    redFlags: [
      "niemożność zrobienia 4 kroków po urazie",
      "uczucie „kopnięcia” w łydkę i nagła słabość przy wspięciu na palce",
      "ból kości narastający przy każdym kroku (możliwe złamanie zmęczeniowe)",
      "obrzęk, ból i ocieplenie łydki (ryzyko zakrzepicy)",
      "rana na stopie, która się nie goi (zwłaszcza przy cukrzycy)",
    ],
  },
  dziecko: {
    redFlags: [
      "ból, który budzi dziecko w nocy lub jest coraz silniejszy",
      "utykanie bez wyraźnej przyczyny trwające kilka dni",
      "sztywna, bolesna stopa lub różnica między stronami, która się pogłębia",
      "gorączka z bólem kończyny",
    ],
  },
}

// Bóle po operacji: brak bólu NIE oznacza, że można przyspieszać.
const BOL_PO_OPERACJI = [
  ["0–3 / 10 · w porządku", "Ćwicz dalej zgodnie z planem. Brak bólu nie znaczy, że tkanka już się zrosła, więc nie przyspieszaj."],
  ["4–5 / 10 · zwolnij", "Zmniejsz zakres i liczbę powtórzeń. Jeśli ból nie wróci do normy do rana, napisz do mnie."],
  ["powyżej 5 / 10 · przerwij", "Odpuść ćwiczenia tego dnia i zgłoś to w aplikacji."],
]
const ALARM_BARK = [
  "gorączka, wyciek lub narastające zaczerwienienie rany",
  "silny ból, który nie słabnie po lekach",
  "drętwienie lub osłabienie ręki, które nie mija po ustąpieniu znieczulenia",
  "nagły ból lub „strzał” w barku po szarpnięciu albo upadku",
  "obrzęk i ból łydki albo całej ręki; przy duszności lub bólu w klatce dzwoń pod 112",
]

export const GUIDES = [
  // ── PO OPERACJI (własne zasady bólu, tabela ograniczeń i lista potrzebnych rzeczy) ──
  {
    match: "Szycie Stożka Rotatorów",
    region: "bark",
    prom: "spadi",
    pdfs: [],
    about:
      "Podczas operacji zerwane ścięgno zostało przymocowane do kości ramiennej, zwykle na małych kotwicach. Kotwice trzymają je na miejscu, ale ścięgno musi jeszcze przyrosnąć, a to trwa miesiące. Dlatego najpierw je chronimy, potem odzyskujemy ruch, a dopiero na końcu siłę.",
    facts: [
      "Przez pierwsze 6 tygodni operowana ręka nie unosi się sama, nawet jeśli nic nie boli.",
      "Trening siły stożka zaczyna się najwcześniej w 13. tygodniu i za zgodą operatora.",
      "Zalecenia z Twojej karty wypisowej są zawsze ważniejsze niż ten przewodnik.",
    ],
    limits: [
      ["Tyg. 0–3", "Dłoń, nadgarstek, spacery. Barkiem rusza tylko fizjoterapeuta.", "Unoszenia ręki, podnoszenia czegokolwiek, podpierania się, sięgania za plecy. Temblak w dzień i w nocy."],
      ["Tyg. 4–6", "Ruch z pomocą zdrowej ręki: unoszenie do 90°, obrót na zewnątrz do 20°.", "Samodzielnego unoszenia ręki i dźwigania. Temblak zostaje."],
      ["Tyg. 7–12", "Samodzielny ruch, zakres rośnie co 2 tygodnie. Lekka guma na łopatkę.", "Dźwigania powyżej ok. 4 kg i podnoszenia na wyprostowanej ręce."],
      ["Tyg. 13–24", "Trening siły, po zgodzie operatora.", "Szarpania, rzucania i unoszenia ciężaru bokiem na prostej ręce."],
    ],
    limitsNote: "Terminy dotyczą zerwań do ok. 3 cm. Przy większych, przy szyciu kilku ścięgien lub mięśnia podłopatkowego i przy zabiegu na ścięgnie bicepsa plan jest inny i ustalam go z Tobą osobno.",
    pain: BOL_PO_OPERACJI,
    needs: ["dodatkowa poduszka pod łokieć do spania", "kij lub parasol do ćwiczeń z pomocą zdrowej ręki", "miękka piłeczka do ściskania", "guma oporowa, najlżejsza (od 7. tygodnia)"],
    redFlags: ALARM_BARK,
  },
  {
    match: "Stabilizacja (Bankart)",
    region: "bark",
    prom: "spadi",
    pdfs: [],
    about:
      "Po zwichnięciach obrąbek, czyli chrząstkowy brzeg panewki, oderwał się i przestał stabilizować bark. Podczas operacji został przymocowany z powrotem. Naprawę najmocniej rozciąga obrót ręki na zewnątrz, dlatego ten ruch odzyskujemy powoli i nigdy na siłę.",
    facts: [
      "Najgorsza dla barku pozycja to ręka uniesiona w bok i odchylona do tyłu, jak do rzutu.",
      "Pełny zakres ruchu wraca zwykle ok. 12. tygodnia. Nie trzeba się z nim ścigać.",
      "Do sportów kontaktowych i rzutów wracasz najwcześniej po ok. 5 miesiącach, za zgodą operatora.",
    ],
    limits: [
      ["Tyg. 0–3", "Dłoń, nadgarstek, łokieć. Od 2. tygodnia unoszenie z pomocą do 90°.", "Obracania ręki na zewnątrz poza pozycję „dłoń na wprost”, sięgania w bok i do tyłu, dźwigania. Temblak."],
      ["Tyg. 4–6", "Obrót na zewnątrz do 20°, potem do 40°. Lekka guma na łopatkę.", "Pozycji „do rzutu”, podpierania się i dociągania na siłę."],
      ["Tyg. 7–15", "Pełny ruch i trening siły.", "Sportów kontaktowych, rzucania, zwisów na drążku."],
      ["Tyg. 16–24", "Pompki, praca nad głową, rzuty piłką etapami.", "Sportu kontaktowego bez zgody operatora."],
    ],
    limitsNote: "Zalecenia z Twojej karty wypisowej są zawsze ważniejsze niż ta tabela.",
    pain: BOL_PO_OPERACJI,
    needs: ["dodatkowa poduszka pod łokieć do spania", "kij lub parasol do ćwiczeń z pomocą zdrowej ręki", "miękka piłeczka do ściskania", "guma oporowa, najlżejsza (od 4. tygodnia)"],
    redFlags: ["uczucie „wyskoczenia” barku lub jego zniekształcenie", ...ALARM_BARK],
  },
  {
    match: "Odbarczenie Podbarkowe",
    region: "bark",
    prom: "spadi",
    pdfs: [],
    about:
      "Podczas zabiegu operator oczyścił przestrzeń nad ścięgnami barku. Żadne ścięgno nie było szyte, więc możesz ruszać ręką od pierwszych dni. Ruch zmniejsza sztywność i ból, a siłę odbudowujemy, gdy bark porusza się swobodnie.",
    facts: [
      "Temblak służy tylko do wygody. Odkładasz go, gdy ból na to pozwala.",
      "Krótkie ćwiczenia 2–3 razy dziennie działają lepiej niż jedna długa sesja.",
      "Bark może pobolewać przez kilka tygodni, także w nocy. To zwykle mija stopniowo.",
    ],
    limits: [
      ["Do 6. tygodnia", "Codzienne czynności i coraz większy zakres ruchu.", "Ciężkiego dźwigania i pracy powyżej barku."],
      ["Do 8. tygodnia", "Ruch w zakresie bez bólu.", "Pozycji „do rzutu”. Po usunięciu końca obojczyka także ruchu ręki w poprzek klatki."],
      ["Od 7. tygodnia", "Trening siły z gumą, stopniowo praca fizyczna.", "Nagłego powrotu do pełnych obciążeń."],
      ["Od 12. tygodnia", "Powrót do sportów rakietowych, zaczynając od połowy intensywności.", "Gry mimo bólu, który zostaje na następny dzień."],
    ],
    limitsNote: "Jeśli podczas tej samej operacji szyto ścięgno lub obrąbek, ten przewodnik nie jest dla Ciebie. Napisz do mnie.",
    pain: BOL_PO_OPERACJI,
    needs: ["kij lub parasol do ćwiczeń z pomocą zdrowej ręki", "guma oporowa w 2–3 oporach", "ściana i blat", "zimny okład i ściereczka"],
    redFlags: ALARM_BARK,
  },
  {
    match: "Szycie Łąkotki",
    region: "kolano",
    prom: "KOOS — Wyniki leczenia kolana",
    pdfs: ["Pekniecie Lakotki"],
    about:
      "Łąkotka to amortyzator między udem a podudziem. Operator jej nie usunął, tylko zszył, dzięki czemu kolano zachowuje naturalną ochronę. Ceną jest dłuższa rehabilitacja, bo łąkotka jest słabo ukrwiona i goi się powoli.",
    facts: [
      "Pełny wyprost kolana to cel numer jeden na pierwsze tygodnie. Poduszkę kładź pod piętę, nigdy pod kolano.",
      "Do 12. tygodnia bez głębokich przysiadów, kucania i klęczenia na piętach.",
      "Powrót do pełnego sportu najwcześniej po 6 miesiącach i po testach siły.",
    ],
    limits: [
      ["Tyg. 0–3", "Napinanie uda, wyprost, zginanie z pomocą rąk do 90°.", "Chodzenia bez kul i ortezy, zginania siłą własnych mięśni, skrętów na operowanej nodze."],
      ["Tyg. 4–6", "Stopniowe obciążanie nogi, tyle ile pozwolił operator.", "Przysiadów, kucania i klękania."],
      ["Tyg. 7–12", "Chód bez kul, płytkie przysiady do ok. 60°, rower bez oporu.", "Biegania, skoków, pływania żabką i głębokiego zgięcia."],
      ["Tyg. 13–20", "Mocniejszy trening. Bieganie po teście siły.", "Nagłych zmian kierunku i skrętów na jednej nodze."],
    ],
    limitsNote: "Po szyciu rozdarcia promienistego zwykle nie obciąża się nogi przez 6 tygodni. Obciążanie, ortezę i kąt zgięcia zawsze ustala operator, a jego zalecenia są ważniejsze niż ta tabela.",
    pain: BOL_PO_OPERACJI,
    needs: ["ręcznik: wałek pod piętę i pomoc przy zginaniu", "zimny okład i ściereczka", "stabilny blat lub krzesło do podparcia", "guma oporowa i niski stopień (od 7. tygodnia)"],
    redFlags: [
      "gorączka, wyciek lub narastające zaczerwienienie rany",
      "ból, obrzęk i ocieplenie łydki; przy duszności lub bólu w klatce dzwoń pod 112",
      "kolano zablokowane — nie da się go wyprostować",
      "nagły duży obrzęk kolana lub „strzał” w kolanie",
      "silny ból, który nie słabnie po lekach",
    ],
  },
  // ── PO URAZACH (po operacji lub bez: `uraz` zmienia nagłówek tabeli i tekst o układzie nerwowym) ──
  {
    match: "Zerwanie Ścięgna Achillesa",
    uraz: true,
    region: "stopa",
    prom: "FAAM — Funkcja Stopy i Kostki",
    pdfs: [],
    about:
      "Ścięgno Achillesa łączy łydkę z piętą i daje siłę do wybicia przy każdym kroku. Po zerwaniu może się zrosnąć po szyciu albo bez operacji, w specjalnym bucie. W obu przypadkach najważniejsze jest to samo: nie rozciągnąć ścięgna, zanim się zrośnie, i potem cierpliwie odbudować siłę łydki.",
    facts: [
      "Nie rozciągaj łydki. Zrośnięte „na długo” ścięgno na stałe osłabia wybicie.",
      "Najwięcej ponownych zerwań zdarza się w pierwszych tygodniach po odstawieniu buta: uważaj na schodach i mokrej podłodze.",
      "Bieganie zwykle po ok. 6 miesiącach, sport z nagłymi startami po 9–12 miesiącach.",
    ],
    limits: [
      ["Tyg. 0–2", "Odpoczynek z nogą w górze, ćwiczenia uda, bioder i brzucha.", "Zdejmowania szyny, ruszania stopą i stawania na nodze bez zgody lekarza."],
      ["Tyg. 3–6", "Obciążanie w bucie z klinami, tyle ile pozwolił lekarz.", "Przyciągania palców do siebie powyżej kąta prostego i stawania bez buta."],
      ["Tyg. 7–12", "Stopniowe wyjście z buta, podkładka pod piętę, wspięcia obunóż na podłodze.", "Chodzenia boso, rozciągania łydki, wspięć na stopniu, szybkiego marszu."],
      ["Tyg. 13–24", "Mocniejszy trening, wspięcia na jednej nodze.", "Biegania, skoków, nagłych startów, opuszczania pięty poniżej stopnia."],
    ],
    limitsNote: "Bez operacji but odstawia się zwykle później, ok. 10–11 tygodni od urazu. Kliny, obciążanie i leki przeciwzakrzepowe ustala lekarz, a jego zalecenia są ważniejsze niż ta tabela.",
    pain: BOL_PO_OPERACJI,
    needs: ["podkładki pod piętę do zwykłych butów", "osłona na but lub gips pod prysznic", "stabilny blat do podparcia", "guma oporowa, najlżejsza (od 7. tygodnia)"],
    redFlags: [
      "„strzał” lub nagły ból w łydce, brak siły do wspięcia na palce — jedź na SOR",
      "ból, obrzęk i ocieplenie łydki; przy duszności lub bólu w klatce dzwoń pod 112",
      "gips lub but uciska, palce są zimne, sine lub drętwe",
      "gorączka, wyciek lub narastające zaczerwienienie rany",
    ],
  },
  {
    match: "Złamanie Kostki",
    uraz: true,
    region: "stopa",
    prom: "FAAM — Funkcja Stopy i Kostki",
    pdfs: [],
    about:
      "Kość zrasta się zwykle ok. 6 tygodni, niezależnie od tego, czy trzyma ją płytka, czy gips lub but. Kostka po unieruchomieniu jest sztywna, słaba i puchnie wieczorem. To normalne i mija dzięki ruchowi, sile i czasowi.",
    facts: [
      "Ile obciążać nogę, decyduje lekarz. Stabilne złamania często od razu w bucie, po operacji bywa różnie.",
      "Obrzęk może wracać wieczorem nawet przez 6 miesięcy.",
      "Równowaga i siła łydki są tak samo ważne jak zrośnięta kość, bo chronią przed kolejnym urazem.",
    ],
    limits: [
      ["Tyg. 0–6", "Noga w górze, ćwiczenia uda i bioder, ruch stopy, gdy lekarz pozwoli.", "Stawania bez buta lub ortezy i większego obciążania, niż zalecił lekarz."],
      ["Tyg. 7–12", "Odstawianie buta i kul, rozciąganie łydki, wspięcia obunóż.", "Biegania, skoków i chodzenia po nierównym terenie."],
      ["Tyg. 13–16", "Mocniejszy trening na jednej nodze, schody.", "Biegania, skoków i sportu kontaktowego."],
      ["Tyg. 17–20", "Małe skoki obunóż, szybki marsz.", "Biegania i sportu z nagłymi zwrotami."],
    ],
    limitsNote: "Tabela dotyczy głównie kostki po operacji. Stabilne złamanie bez operacji goi się szybciej i często pozwala wrócić do sportu po 8–12 tygodniach. Zalecenia lekarza są ważniejsze niż ta tabela.",
    pain: BOL_PO_OPERACJI,
    needs: ["poduszki, żeby trzymać nogę wyżej", "zimny okład i ściereczka", "stabilny blat do podparcia", "guma oporowa i niski stopień (od 7. tygodnia)"],
    redFlags: [
      "ból, obrzęk i ocieplenie łydki; przy duszności lub bólu w klatce dzwoń pod 112",
      "gips lub but uciska, palce są zimne, sine lub drętwe",
      "gorączka, wyciek lub narastające zaczerwienienie rany",
      "nagłe nasilenie bólu lub nowe zniekształcenie kostki",
    ],
  },
  {
    match: "Złamanie Nadgarstka",
    uraz: true,
    region: "reka",
    prom: "QuickDASH — Kończyna górna (skrócony)",
    pdfs: [],
    about:
      "Najczęściej łamie się koniec kości promieniowej, tuż przy nadgarstku, po upadku na wyprostowaną rękę. Kość zrasta się w ok. 6 tygodni w gipsie albo na płytce. Zdjęcie gipsu to początek powrotu do sprawności, a nie jego koniec.",
    facts: [
      "Ruszaj palcami, łokciem i barkiem od pierwszego dnia, żeby nie zesztywniały.",
      "Sztywność i osłabienie po gipsie są normalne i mogą ustępować przez wiele miesięcy.",
      "Krótko, ale często: kilka małych sesji dziennie działa lepiej niż jedna długa.",
    ],
    limits: [
      ["Tyg. 0–5", "Ruch palców, łokcia i barku, lekkie czynności.", "Dźwigania, mocnego ściskania, podpierania się i prowadzenia auta."],
      ["Tyg. 6–8", "Ruch nadgarstka we wszystkich kierunkach, lekkie prace domowe.", "Podpierania się na dłoni, dźwigania i dociągania na siłę."],
      ["Tyg. 9–12", "Rozciąganie, lekkie ciężarki, oparcie dłoni o stół.", "Pompek, ciężkich zakupów i sportu kontaktowego."],
      ["Od 13. tyg.", "Podpór na podłodze, większe ciężary, stopniowo sport.", "Pracy z dużym ciężarem i sportu kontaktowego bez zgody lekarza."],
    ],
    limitsNote: "Po operacji płytką ruch nadgarstka zaczyna się zwykle wcześniej, ok. 2 tygodnie po zabiegu. Złamanie wchodzące do stawu: podpór dopiero po 10–12 tygodniach. Zalecenia lekarza są ważniejsze niż ta tabela.",
    pain: BOL_PO_OPERACJI,
    needs: ["ciepły ręcznik lub termofor przed ćwiczeniami", "bardzo miękka piłka", "mała butelka wody lub ciężarek 0,5–1 kg (od 9. tygodnia)", "stabilny stół"],
    redFlags: [
      "gips uciska, palce są sine, zimne albo nie możesz nimi ruszać",
      "narastające drętwienie lub mrowienie palców",
      "bardzo silny ból, a skóra jest napięta, spocona lub zmienia kolor",
      "kciuk nagle przestał się prostować",
      "gorączka, wyciek lub zaczerwienienie rany",
    ],
  },
  // ── BARK ────────────────────────────────────────────────────────────────
  {
    match: "Impingement + Tendinopatia Stożka",
    region: "bark",
    prom: "spadi",
    pdfs: ["Stozek Rotatorow"],
    about:
      "Ból barku przy unoszeniu ręki najczęściej wynika z przeciążenia ścięgien stożka rotatorów. Ścięgno nie jest „zerwane” ani „zużyte” — straciło tolerancję na obciążenie. Najlepiej udokumentowanym leczeniem jest stopniowo dawkowany trening: od izometrii i kontroli łopatki do ćwiczeń z gumą w coraz większym zakresie.",
    facts: [
      "Poprawa zwykle pojawia się po 6–12 tygodniach regularnych ćwiczeń.",
      "Lekki ból w trakcie ćwiczeń (do 3–4/10) jest dopuszczalny, jeśli mija do następnego dnia.",
      "Unikaj przez jakiś czas długiej pracy z rękami nad głową — nie unikaj ruchu w ogóle.",
    ],
  },
  {
    match: "Niestabilność Barku",
    region: "bark",
    prom: "spadi",
    pdfs: [],
    about:
      "Po zwichnięciu bark potrzebuje czasu, żeby więzadła i torebka się wygoiły, a mięśnie nauczyły się na nowo „trzymać” głowę kości ramiennej w panewce. Rehabilitacja prowadzi od ochrony stawu, przez stabilizację łopatki i stożka rotatorów, do ćwiczeń szybkich i w pozycjach, w których doszło do urazu.",
    facts: [
      "Najbardziej narażona jest pozycja ręki uniesionej w bok i obróconej do tyłu (jak przy rzucie) — wracamy do niej na końcu.",
      "Kolejne zwichnięcie po ćwiczeniach to sygnał do konsultacji ortopedycznej.",
      "U młodych osób uprawiających sporty kontaktowe ryzyko nawrotu jest wyższe — omów to z fizjoterapeutą.",
    ],
  },
  {
    match: "Zamrożony Bark",
    region: "bark",
    prom: "spadi",
    pdfs: ["Zamrozony Bark"],
    about:
      "Zamrożony bark to zapalenie i obkurczenie torebki stawowej. Przebiega w fazach: bolesnej (zamrażanie), sztywnej (zamrożenie) i powrotu ruchu (rozmrażanie). Choroba ustępuje samoistnie, ale trwa często 1–2 lata — ćwiczenia skracają ten czas i zmniejszają ból.",
    facts: [
      "W fazie bolesnej ćwicz delikatnie, w zakresie bez ostrego bólu — forsowanie nasila stan zapalny.",
      "Częściej i krócej działa lepiej niż rzadko i mocno: kilka krótkich serii w ciągu dnia.",
      "Częściej dotyczy osób z cukrzycą i chorobami tarczycy — warto mieć je pod kontrolą.",
    ],
  },
  // ── BIODRO ──────────────────────────────────────────────────────────────
  {
    match: "Ból Przedni Biodra",
    region: "biodro",
    prom: "HOOS — Wyniki leczenia biodra",
    pdfs: [],
    about:
      "Ból w pachwinie u osób aktywnych często wynika z konfliktu udowo-panewkowego (FAI) albo przeciążenia przywodzicieli. Kształt kości to tylko część historii — o objawach decyduje głównie obciążenie i siła mięśni wokół biodra. Program wzmacnia pośladki, przywodziciele i tułów oraz uczy, jak dawkować pozycje głębokiego zgięcia biodra.",
    facts: [
      "Głębokie przysiady i długie siedzenie w niskim fotelu mogą nasilać ból — na początku je ogranicz.",
      "Ćwiczenie Copenhagen ma dobre dowody w zapobieganiu urazom pachwiny u sportowców.",
      "Powrót do biegu i zmian kierunku następuje stopniowo, gdy ból przy ćwiczeniach jest ≤ 2/10.",
    ],
  },
  {
    match: "Endoproteza Biodra",
    region: "biodro",
    prom: "Oxford Hip Score (OHS)",
    pdfs: [],
    about:
      "Po wszczepieniu endoprotezy biodra celem jest bezpieczny powrót do chodzenia, schodów i codziennych czynności. Przy dostępie tylnym przez pierwsze tygodnie obowiązują zasady ochrony stawu (bez głębokiego zgięcia, zakładania nogi na nogę i skrętu do środka). Siła mięśni pośladkowych to najważniejszy czynnik sprawnego chodu.",
    facts: [
      "Zasady ochrony stawu stosuj tak długo, jak zalecił operator (zwykle 6–12 tygodni).",
      "Codzienny spacer, stopniowo wydłużany, to część programu — nie dodatek.",
      "Gorączka, sączenie z rany lub ból i obrzęk łydki wymagają pilnego kontaktu z lekarzem.",
    ],
  },
  {
    match: "Koksartroza",
    region: "biodro",
    prom: "Oxford Hip Score (OHS)",
    pdfs: ["Bol Biodra Koksartroza", "Zwyrodnienie Stawow"],
    about:
      "Choroba zwyrodnieniowa biodra to nie „zużycie”, które musi postępować. Ćwiczenia i edukacja są leczeniem pierwszego wyboru we wszystkich wytycznych (OARSI, NICE) — zmniejszają ból i poprawiają chód podobnie jak leki przeciwbólowe, bez ich skutków ubocznych.",
    facts: [
      "Ruch odżywia chrząstkę — długie unieruchomienie szkodzi bardziej niż umiarkowany ból.",
      "Efekty programu ocenia się po 6–8 tygodniach; najlepsze dają ćwiczenia wykonywane 2–3× w tygodniu przez dłuższy czas.",
      "Redukcja masy ciała (nawet 5%) wyraźnie zmniejsza obciążenie stawu.",
    ],
  },
  {
    match: "Tendinopatia Pośladkowa",
    region: "biodro",
    prom: "Oxford Hip Score (OHS)",
    pdfs: ["Zapalenie Kaletki Kretarzowej"],
    about:
      "Ból po bocznej stronie biodra (dawniej „zapalenie kaletki”) to najczęściej przeciążenie ścięgien mięśni pośladkowych. Ścięgna źle znoszą ucisk — dlatego ważne są pozycje: nie krzyżuj nóg, nie stój „na jednym biodrze”, śpij z poduszką między kolanami. Program łączy unikanie ucisku ze stopniowym wzmacnianiem (badanie LEAP).",
    facts: [
      "Edukacja + ćwiczenia działają lepiej niż zastrzyk sterydowy po 8 tygodniach i w dłuższym czasie.",
      "Rozciąganie pasma biodrowo-piszczelowego zwykle nasila objawy — nie jest częścią programu.",
      "Izometria (napięcie bez ruchu) może doraźnie zmniejszyć ból.",
    ],
  },
  // ── KRĘGOSŁUP / CAŁE CIAŁO ─────────────────────────────────────────────
  {
    match: "Skolioza",
    region: "ledzwie",
    prom: "VAS — Skala bólu",
    pdfs: ["Skolioza", "Skolioza Edukacja"],
    about:
      "Skolioza to trójwymiarowe skrzywienie kręgosłupa. Ćwiczenia specyficzne (np. elementy metody Schroth) uczą autokorekcji — wydłużenia i „odkręcania” tułowia — oraz utrzymywania jej w codziennych pozycjach. U dorosłych celem jest kontrola bólu i sprawność, u młodzieży także ograniczenie progresji.",
    facts: [
      "Najważniejsza jest regularność: krótka codzienna praca nad autokorekcją daje więcej niż rzadki długi trening.",
      "U dzieci i nastolatków w okresie wzrostu potrzebna jest kontrola lekarska (RTG, ewentualnie gorset).",
      "Sport i aktywność są wskazane — skolioza nie jest przeciwwskazaniem do ruchu.",
    ],
  },
  {
    match: "Discektomia",
    region: "ledzwie",
    prom: "Oswestry — Niepełnosprawność kręgosłupa",
    pdfs: ["LBP", "Rwa Kulszowa"],
    about:
      "Po usunięciu fragmentu dysku nerw ma więcej miejsca i ból nogi zwykle szybko się zmniejsza. Przez pierwsze tygodnie chronimy gojące się tkanki, potem stopniowo odbudowujemy wytrzymałość mięśni tułowia, bioder i nawyk ruchu. Wczesny powrót do chodzenia jest bezpieczny i zalecany.",
    facts: [
      "Chodź codziennie od pierwszych dni — to najlepsze ćwiczenie na start.",
      "Mrowienie lub drętwienie może ustępować tygodniami, bo nerw goi się powoli.",
      "Powrót bólu nogi z osłabieniem lub zaburzeniami oddawania moczu wymaga pilnej konsultacji.",
    ],
  },
  {
    match: "Dolny Skrzyżowany",
    region: "ledzwie",
    prom: "Oswestry — Niepełnosprawność kręgosłupa",
    pdfs: ["LBP", "Ergonomia W Pracy"],
    about:
      "Pogłębiona lordoza i przodopochylenie miednicy często towarzyszą długiemu siedzeniu i słabej kontroli tułowia. Postawa sama w sobie rzadko jest przyczyną bólu — ale lepsza kontrola miednicy, silniejsze pośladki i mięśnie brzucha oraz większa ruchomość bioder zwykle zmniejszają dolegliwości.",
    facts: [
      "Nie ma jednej „idealnej” postawy — najlepsza jest kolejna, czyli częsta zmiana pozycji.",
      "Co 30–45 minut siedzenia wstań na 1–2 minuty.",
      "Siła i wytrzymałość mięśni pracują dla Ciebie także poza ćwiczeniami.",
    ],
  },
  {
    match: "Kręgozmyk",
    region: "ledzwie",
    prom: "Oswestry — Niepełnosprawność kręgosłupa",
    pdfs: ["LBP"],
    about:
      "Kręgozmyk to przesunięcie kręgu względem sąsiedniego. W stopniu I–II leczenie zachowawcze jest skuteczne u większości osób: ćwiczenia stabilizujące, kontrola ruchów wyprostnych i stopniowe zwiększanie obciążeń. Ćwiczenia z naciskiem na zgięcie i neutralną pozycję zwykle są lepiej tolerowane niż mocne przeprosty.",
    facts: [
      "Na początku unikaj długiego stania w przeproście i ćwiczeń typu „mostek gimnastyczny”.",
      "Ból promieniujący do nóg z drętwieniem omów z fizjoterapeutą.",
      "Program utrzymaniowy po zakończeniu protokołu chroni przed nawrotami.",
    ],
  },
  {
    match: "Nieswoiste Bóle Kręgosłupa Lędźwiowego",
    region: "ledzwie",
    prom: "Oswestry — Niepełnosprawność kręgosłupa",
    pdfs: ["LBP", "Bol Przewlekly"],
    about:
      "Większość bólów krzyża nie ma jednej uchwytnej przyczyny i nie oznacza uszkodzenia kręgosłupa. Kręgosłup jest mocny i stworzony do ruchu. Ból jest sygnałem ochronnym, na który wpływają też stres, sen i obawy. Najlepiej udokumentowane jest stopniowe wracanie do aktywności i ćwiczenia, które lubisz i będziesz wykonywać.",
    facts: [
      "Leżenie w łóżku opóźnia powrót do zdrowia — pozostań aktywny w granicach tolerancji.",
      "Zmiany w RTG/MRI (np. „zwyrodnienia”, „wypukliny”) są częste u osób bez bólu.",
      "Ból w trakcie ćwiczeń do 4/10, który nie narasta następnego dnia, jest akceptowalny.",
    ],
  },
  {
    match: "Rwa Kulszowa",
    region: "ledzwie",
    prom: "Oswestry — Niepełnosprawność kręgosłupa",
    pdfs: ["Rwa Kulszowa"],
    about:
      "Rwa kulszowa to ból promieniujący do nogi z podrażnienia korzenia nerwowego, najczęściej przez dysk. U większości osób objawy wyraźnie zmniejszają się w ciągu 6–12 tygodni. Pierwszy cel to „centralizacja” — przesunięcie bólu z nogi w stronę kręgosłupa, potem ćwiczenia ślizgowe nerwu i stabilizacja.",
    facts: [
      "Ból cofający się z nogi do pleców to dobry znak, nawet jeśli plecy bolą bardziej.",
      "Ćwiczenia nerwu wykonuj delikatnie — bez nasilania mrowienia na dłużej niż kilka minut.",
      "Narastające osłabienie stopy lub zaburzenia oddawania moczu wymagają pilnej konsultacji.",
    ],
  },
  {
    match: "Górny Skrzyżowany",
    region: "szyja",
    prom: "NDI — Wskaźnik Niepełnosprawności Szyi",
    pdfs: ["Ergonomia W Pracy", "Bol Szyjny I Karku"],
    about:
      "Wysunięta głowa i zaokrąglone plecy często idą w parze z bólem karku i napięciem barków przy pracy siedzącej. Program poprawia ruchomość odcinka piersiowego, wzmacnia głębokie zginacze szyi i mięśnie łopatki oraz uczy częstej zmiany pozycji.",
    facts: [
      "Ekran na wysokości oczu i podparte przedramiona zmniejszają obciążenie karku.",
      "Krótkie przerwy ruchowe w pracy działają lepiej niż „pilnowanie” postawy przez cały dzień.",
      "Efekty siłowe pojawiają się po 6–8 tygodniach.",
    ],
  },
  {
    match: "Cervicogenny Ból Głowy",
    region: "szyja",
    prom: "NDI — Wskaźnik Niepełnosprawności Szyi",
    pdfs: ["Migrena I Bole Glowy"],
    about:
      "Szyjnopochodny ból głowy zaczyna się zwykle w karku i promieniuje do potylicy, skroni lub oka po jednej stronie. Najlepsze dowody ma połączenie terapii manualnej z treningiem głębokich zginaczy szyi i mięśni łopatki (protokół Jull).",
    facts: [
      "Prowadź dzienniczek bólów głowy — pomoże ocenić postęp.",
      "Nadużywanie leków przeciwbólowych (ponad 10–15 dni w miesiącu) samo może wywoływać bóle głowy.",
      "Nagły, bardzo silny ból głowy lub objawy neurologiczne wymagają pilnej pomocy lekarskiej.",
    ],
  },
  {
    match: "Nieswoiste Bóle Szyi",
    region: "szyja",
    prom: "NDI — Wskaźnik Niepełnosprawności Szyi",
    pdfs: ["Bol Szyjny I Karku"],
    about:
      "Ból karku bez konkretnej przyczyny jest bardzo częsty i zwykle ma dobre rokowanie. Ruch jest bezpieczny i pomaga — sztywne trzymanie głowy przedłuża dolegliwości. Program prowadzi od delikatnej mobilizacji do ćwiczeń siły i wytrzymałości szyi i obręczy barkowej.",
    facts: [
      "Większość epizodów wyraźnie poprawia się w ciągu kilku tygodni.",
      "Kołnierz ortopedyczny nie jest zalecany przy nieswoistym bólu szyi.",
      "Sen, stres i ilość ruchu w ciągu dnia mają wpływ na ból karku.",
    ],
  },
  {
    match: "Radikulopatia Szyjna",
    region: "szyja",
    prom: "NDI — Wskaźnik Niepełnosprawności Szyi",
    pdfs: ["Bol Szyjny I Karku", "Neuropatia"],
    about:
      "Ból promieniujący z szyi do ręki, z mrowieniem lub drętwieniem, wynika z podrażnienia korzenia nerwowego. U większości osób objawy ustępują w ciągu kilku tygodni do miesięcy bez operacji. Program łączy pozycje odciążające, ćwiczenia ślizgowe nerwów i stopniowe wzmacnianie.",
    facts: [
      "Ręka położona na głowie często zmniejsza ból — możesz z tego korzystać.",
      "Ćwiczenia nerwu nie powinny nasilać mrowienia na dłużej niż kilka minut.",
      "Narastające osłabienie ręki lub chwiejny chód to sygnał do pilnej konsultacji.",
    ],
  },
  // ── KOLANO ──────────────────────────────────────────────────────────────
  {
    match: "Ból Przedni Kolana",
    region: "kolano",
    prom: "kujala",
    pdfs: ["PFPS Kolano Skoczka"],
    about:
      "Ból wokół lub za rzepką nasila się przy schodach, przysiadach, bieganiu i długim siedzeniu. To przeciążenie stawu rzepkowo-udowego, a nie „ścieranie chrząstki”. Najlepsze wyniki daje połączenie ćwiczeń bioder i uda z mądrym dawkowaniem obciążeń (wytyczne Paryskie / Crossley).",
    facts: [
      "Ćwiczenia biodra + kolana działają lepiej niż samego kolana.",
      "Ogranicz na kilka tygodni to, co prowokuje ból, zamiast całkowicie przestać biegać czy ćwiczyć.",
      "Plastrowanie rzepki lub wkładki mogą pomóc doraźnie — omów to z fizjoterapeutą.",
    ],
  },
  {
    match: "Endoproteza Kolana",
    region: "kolano",
    prom: "Oxford Knee Score",
    pdfs: [],
    about:
      "Po endoprotezie kolana najważniejsze w pierwszych tygodniach jest odzyskanie pełnego wyprostu i zgięcia (co najmniej 90°, docelowo ok. 110–120°) oraz siły mięśnia czworogłowego. Obrzęk i ból po ćwiczeniach są normalne przez kilka miesięcy — rehabilitacja trwa zwykle 3–6 miesięcy.",
    facts: [
      "Nie podkładaj poduszki pod kolano w leżeniu — utrwala to brak wyprostu.",
      "Chłodzenie i uniesienie nogi po ćwiczeniach zmniejsza obrzęk.",
      "Gorączka, zaczerwienienie rany lub ból i obrzęk łydki wymagają pilnego kontaktu z lekarzem.",
    ],
  },
  {
    match: "Gonartroza",
    region: "kolano",
    prom: "Oxford Knee Score",
    pdfs: ["Zwyrodnienie Stawow"],
    about:
      "Choroba zwyrodnieniowa kolana najlepiej reaguje na ćwiczenia siłowe i aktywność — tak mówią wszystkie aktualne wytyczne. Program wzmacnia mięśnie uda i biodra, poprawia równowagę i uczy dawkowania obciążeń (model GLA:D). Ból w trakcie ćwiczeń nie oznacza niszczenia stawu.",
    facts: [
      "Ból do 5/10 w trakcie ćwiczeń jest akceptowalny, jeśli wraca do normy w ciągu doby.",
      "Spacery, rower i pływanie są bezpieczne i polecane.",
      "Każdy kilogram masy ciała mniej to ok. 4 kg mniejsze obciążenie kolana przy chodzie.",
    ],
  },
  {
    match: "Koślawe Kolana — Dorosły",
    region: "kolano",
    prom: "KOOS — Wyniki leczenia kolana",
    pdfs: [],
    about:
      "Kolana schodzące do środka przy przysiadzie, schodach czy lądowaniu to często kwestia kontroli ruchu: słabszych mięśni pośladkowych i stopy. Ćwiczenia nie zmienią ustawienia kości, ale poprawią sposób, w jaki kolano pracuje pod obciążeniem — a to zmniejsza ryzyko przeciążeń.",
    facts: [
      "Trening przed lustrem pomaga wyczuć prawidłowe ustawienie kolana nad stopą.",
      "Guma nad kolanami przypomina o aktywnym ustawieniu kolan na zewnątrz.",
      "Jeśli dochodzi ból kolana, omów z fizjoterapeutą zmiany w programie.",
    ],
  },
  {
    match: "Koślawe Kolana — Dziecko",
    region: "dziecko",
    prom: null,
    pdfs: [],
    about:
      "U dzieci między 3. a 7. rokiem życia koślawość kolan jest fizjologiczna i zwykle sama się zmniejsza do około 10 lat. Ćwiczenia w formie zabawy wzmacniają mięśnie stóp i bioder oraz uczą dobrego ustawienia nóg przy skokach i przysiadach.",
    facts: [
      "Ćwiczenia mają być zabawą — 10–15 minut dziennie wystarczy.",
      "Kontrola u ortopedy jest wskazana, gdy koślawość narasta, jest asymetryczna lub towarzyszy jej ból.",
      "Aktywność ruchowa na co dzień (bieganie, skakanie, wspinanie) to najlepsza profilaktyka.",
    ],
  },
  {
    match: "Łąkotka",
    region: "kolano",
    prom: "KOOS — Wyniki leczenia kolana",
    pdfs: ["Pekniecie Lakotki"],
    about:
      "Uszkodzenie łąkotki, zwłaszcza zwyrodnieniowe u osób po 35. roku życia, bardzo często dobrze reaguje na ćwiczenia — w badaniach wyniki były podobne jak po artroskopii. Program zmniejsza obrzęk, przywraca ruch i buduje siłę mięśni, które odciążają łąkotkę.",
    facts: [
      "Prawdziwe zablokowanie kolana (brak możliwości wyprostu) wymaga konsultacji ortopedycznej.",
      "Przez pierwsze tygodnie unikaj głębokich przysiadów z rotacją kolana.",
      "Po szyciu łąkotki obowiązuje osobny protokół ustalony z chirurgiem.",
    ],
  },
  {
    match: "Tendinopatia Rzepki",
    region: "kolano",
    prom: "visap",
    pdfs: ["PFPS Kolano Skoczka"],
    about:
      "Kolano skoczka to przeciążenie więzadła rzepki u osób skaczących i biegających. Ścięgno potrzebuje obciążenia, a nie odpoczynku: program zaczyna się od izometrii zmniejszającej ból, przechodzi przez ciężkie, wolne ćwiczenia siłowe, a kończy na stopniowym powrocie do skoków.",
    facts: [
      "Ból ścięgna rano lub w dniu po treningu mówi więcej niż ból w trakcie — obserwuj go.",
      "Odpowiedź ścięgna na trening jest wolna: realny czas poprawy to 3 miesiące i więcej.",
      "Zastrzyki sterydowe w ścięgno nie są zalecane.",
    ],
  },
  {
    match: "Rekonstrukcji ACL",
    region: "kolano",
    prom: "lysholm",
    extraProm: "aclrsi",
    pdfs: ["Rehabilitacja Po ACL", "Uraz ACL"],
    about:
      "Po rekonstrukcji więzadła krzyżowego przedniego rehabilitacja trwa zwykle 9–12 miesięcy. Przechodzisz do kolejnej fazy po spełnieniu kryteriów (wyprost, obrzęk, siła, kontrola ruchu), a nie tylko po upływie czasu. Program opiera się na wytycznych Aspetar (2023) i Melbourne ACL Rehabilitation Guide 2.0.",
    facts: [
      "Pełny wyprost kolana w pierwszych 2 tygodniach to priorytet numer jeden.",
      "Powrót do sportu przed 9. miesiącem i przy sile uda < 90% drugiej nogi wyraźnie zwiększa ryzyko ponownego urazu.",
      "Gotowość psychiczna ma znaczenie — ankieta ACL-RSI pomaga ją ocenić.",
    ],
  },
  {
    match: "ACL — Leczenie Zachowawcze",
    region: "kolano",
    prom: "lysholm",
    extraProm: "aclrsi",
    pdfs: ["Uraz ACL"],
    about:
      "Nie każde zerwanie ACL wymaga operacji. Badanie KANON pokazało, że wiele osób po samej rehabilitacji funkcjonuje podobnie jak po rekonstrukcji, a części z nich więzadło nawet się goi. Program buduje siłę i kontrolę kolana; jeśli mimo ćwiczeń kolano „ucieka”, rozważa się operację.",
    facts: [
      "Decyzję o operacji można bezpiecznie podjąć także po kilku miesiącach rehabilitacji.",
      "Epizody „uciekania” kolana notuj i zgłaszaj — to kluczowa informacja.",
      "Sporty z gwałtownymi zmianami kierunku wymagają szczególnie dobrej siły i kontroli kolana.",
    ],
  },
  // ── ŁOKIEĆ / RĘKA ───────────────────────────────────────────────────────
  {
    match: "Epikondyloza Boczna",
    region: "reka",
    prom: "prtee",
    pdfs: [],
    about:
      "Łokieć tenisisty to przeciążenie ścięgien prostowników nadgarstka przy nadkłykciu bocznym. Dotyczy głównie osób, które dużo chwytają i powtarzają ruchy ręką (praca, sport). Najlepsze długoterminowe wyniki daje stopniowy trening siłowy z kontrolą obciążenia w pracy i w domu.",
    facts: [
      "Naturalny przebieg jest długi (nawet 6–12 miesięcy) — ćwiczenia go skracają.",
      "Zastrzyki sterydowe dają krótką ulgę, ale zwiększają ryzyko nawrotu.",
      "Chwytaj przedmioty dłonią skierowaną do góry, gdy to możliwe — mniej obciąża ścięgno.",
    ],
  },
  {
    match: "Epikondyloza Przyśrodkowa",
    region: "reka",
    prom: "prtee",
    pdfs: ["Lokiec Golfisty"],
    about:
      "Łokieć golfisty to przeciążenie ścięgien zginaczy nadgarstka i nawracacza przy nadkłykciu przyśrodkowym. Leczenie opiera się na zmniejszeniu prowokujących obciążeń i stopniowym wzmacnianiu, od izometrii po ćwiczenia ekscentryczne i chwyt.",
    facts: [
      "Mrowienie małego i serdecznego palca może oznaczać podrażnienie nerwu łokciowego — zgłoś to.",
      "Unikaj długiego opierania się na łokciu.",
      "Poprawa następuje zwykle po 8–12 tygodniach ćwiczeń.",
    ],
  },
  {
    match: "Cieśnia Nadgarstka",
    region: "reka",
    prom: "bctq",
    pdfs: ["Neuropatia"],
    about:
      "Zespół cieśni nadgarstka to ucisk nerwu pośrodkowego w kanale nadgarstka. Daje mrowienie i drętwienie kciuka, wskaziciela i palca środkowego, często w nocy. W postaci łagodnej i umiarkowanej skuteczne są szyna nocna, ćwiczenia ślizgowe nerwu i ścięgien oraz modyfikacja obciążeń.",
    facts: [
      "Szyna utrzymująca nadgarstek prosto w nocy to jedna z najskuteczniejszych metod zachowawczych.",
      "Stałe drętwienie lub zanik mięśni przy kciuku wymagają konsultacji (EMG, chirurg).",
      "Cukrzyca, niedoczynność tarczycy i ciąża zwiększają ryzyko objawów.",
    ],
  },
  {
    match: "Tendinopatia de Quervain",
    region: "reka",
    prom: "QuickDASH — Kończyna górna (skrócony)",
    pdfs: [],
    about:
      "Choroba de Quervaina to podrażnienie ścięgien kciuka w przedziale przy wyrostku rylcowatym kości promieniowej. Często dotyczy rodziców małych dzieci (noszenie dziecka) i osób powtarzających chwyt z odchyleniem nadgarstka. Leczenie: odciążenie (szyna z kciukiem), potem stopniowe ćwiczenia.",
    facts: [
      "Podnoś dziecko „całymi przedramionami”, a nie chwytem między kciukiem a palcami.",
      "Szyna z unieruchomieniem kciuka przez 3–6 tygodni zmniejsza ból.",
      "Brak poprawy po kilku miesiącach to wskazanie do konsultacji (zastrzyk, rzadko zabieg).",
    ],
  },
  // ── STOPA / KOSTKA ──────────────────────────────────────────────────────
  {
    match: "Fasciitis Plantaris",
    region: "stopa",
    prom: "FAAM — Funkcja Stopy i Kostki",
    pdfs: ["Zapalenie Powezi Podeszwowej"],
    about:
      "Ból pięty przy pierwszych krokach rano to typowy objaw przeciążenia rozcięgna podeszwowego. Pomaga połączenie rozciągania, wzmacniania łydki i stopy (wolne wspięcia na palce z ręcznikiem pod palcami) oraz zmniejszenia obciążeń. Większość osób wraca do pełnej sprawności w ciągu kilku miesięcy.",
    facts: [
      "„Ostroga” w RTG występuje też u wielu osób bez bólu — nie jest przyczyną objawów.",
      "Wygodne buty z amortyzacją pięty i unikanie chodzenia boso po twardym pomagają na starcie.",
      "Efekty ćwiczeń wzmacniających pojawiają się po 8–12 tygodniach.",
    ],
  },
  {
    match: "Niestabilność Stawu Skokowego",
    region: "stopa",
    prom: "FAAM — Funkcja Stopy i Kostki",
    pdfs: ["Skrecenie Kostki Bocznej"],
    about:
      "Po skręceniu kostki więzadła goją się tygodniami, a czucie ułożenia stawu i siła mięśni strzałkowych wracają tylko dzięki ćwiczeniom. Bez rehabilitacji nawet co trzecia osoba ma nawracające skręcenia. Program prowadzi od ochrony i ruchu, przez równowagę i siłę, do skoków i zmian kierunku.",
    facts: [
      "Wczesne obciążanie i ruch w granicach bólu przyspieszają gojenie bardziej niż unieruchomienie.",
      "Trening równowagi przez 8–12 tygodni zmniejsza ryzyko kolejnego skręcenia o około połowę.",
      "Niemożność zrobienia 4 kroków po urazie wymaga wykluczenia złamania.",
    ],
  },
  {
    match: "Płaskostopie Dziecięce",
    region: "dziecko",
    prom: null,
    pdfs: [],
    about:
      "Elastyczne płaskostopie u dzieci jest bardzo częste i w większości przypadków nie wymaga leczenia — łuk tworzy się z wiekiem. Ćwiczenia w formie zabawy (chodzenie boso, zbieranie przedmiotów palcami, chodzenie na palcach) wzmacniają mięśnie stopy i poprawiają kontrolę.",
    facts: [
      "Chodzenie boso po różnych powierzchniach (trawa, piasek) to świetny trening stopy.",
      "Wkładki nie są potrzebne przy elastycznym płaskostopiu bez bólu.",
      "Sztywna, bolesna stopa wymaga konsultacji ortopedycznej.",
    ],
  },
  {
    match: "Płaskostopie Nabyte",
    region: "stopa",
    prom: "FAAM — Funkcja Stopy i Kostki",
    pdfs: [],
    about:
      "Obniżenie łuku u dorosłych często wiąże się z przeciążeniem ścięgna mięśnia piszczelowego tylnego. Program wzmacnia mięśnie stopy i łydki, uczy aktywnego „skracania stopy” i kontroli ustawienia kolana nad stopą. Wkładki mogą być uzupełnieniem, zwłaszcza w okresie bólu.",
    facts: [
      "Ból i obrzęk po wewnętrznej stronie kostki to sygnał przeciążenia ścięgna — zgłoś go.",
      "Ćwiczenie „krótkiej stopy” wykonuj też w ciągu dnia, np. przy myciu zębów.",
      "Redukcja masy ciała i dobrze dobrane obuwie zmniejszają obciążenie łuku.",
    ],
  },
  {
    match: "Shin Splints",
    region: "stopa",
    prom: "FAAM — Funkcja Stopy i Kostki",
    pdfs: [],
    about:
      "Ból wzdłuż wewnętrznej krawędzi piszczeli u biegaczy to przeciążenie kości i przyczepów mięśni. Kluczowe jest czasowe zmniejszenie biegania (nie zawsze całkowite), wzmocnienie łydki i bioder oraz stopniowy powrót z kontrolą tygodniowego kilometrażu.",
    facts: [
      "Ból w jednym punkcie kości, nasilający się przy każdym kroku, może oznaczać złamanie zmęczeniowe — wymaga diagnostyki.",
      "Zwiększaj kilometraż o nie więcej niż ok. 10% tygodniowo.",
      "Krótszy krok i nieco wyższa kadencja zmniejszają obciążenie piszczeli.",
    ],
  },
  {
    match: "Tendinopatia Achillesa",
    region: "stopa",
    prom: "VISA-A — Ścięgno Achillesa",
    pdfs: ["Tendinopatia Achillesa"],
    about:
      "Ból ścięgna Achillesa to jego przeciążenie, nie zapalenie wymagające odpoczynku. Ścięgno odbudowuje wytrzymałość tylko pod obciążeniem: program zaczyna się od izometrii i wolnych wspięć, przechodzi do ciężkich i ekscentrycznych ćwiczeń, a kończy na skokach i powrocie do biegania.",
    facts: [
      "Ból do 3–5/10 w trakcie ćwiczeń jest akceptowalny, jeśli rano następnego dnia nie jest gorzej.",
      "Poprawa trwa zwykle 12 tygodni i dłużej — cierpliwość się opłaca.",
      "Rozciąganie samo w sobie nie leczy tendinopatii; kluczowe jest obciążanie.",
    ],
  },
]

// Ścieżki dodane w etapie 3
import { NEW_GUIDES } from "./plan3.mjs"
GUIDES.push(...NEW_GUIDES)
