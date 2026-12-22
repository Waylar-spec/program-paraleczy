// Trzy protokoły po artroskopii barku: odbarczenie, szycie stożka, stabilizacja (Bankart).
//   node --env-file=.env.local protokoly-artroskopia-barku.mjs [--apply | --rollback]
// Podstawa: RJAH NHS 2024 i HSS 2024 (odbarczenie), Mass General Brigham (stożek, małe/średnie
// oraz duże zerwania) + konsensus ASSET 2016 (streszczenie), HSS 2023 (stabilizacja przednia).
// Id utworzonych wierszy: docs/audyt/artroskopia-barku-utworzone.json
import { createClient } from "@supabase/supabase-js"
import { existsSync, readFileSync, renameSync, writeFileSync } from "node:fs"
import { fileURLToPath } from "node:url"

const LOG = fileURLToPath(new URL("../../docs/audyt/artroskopia-barku-utworzone.json", import.meta.url))
const PRACT = "9aa0657a-af0d-4225-af22-9b0610dc00c2"
const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } })
const ok = ({ data, error }, co) => { if (error) throw new Error(`${co}: ${error.message}`); return data }

async function usun(l) {
  if (l.protocols.length) {
    const uzyte = ok(await sb.from("patient_protocols").select("id").in("protocol_id", l.protocols), "pacjenci")
    if (uzyte.length) throw new Error(`Protokół ma już ${uzyte.length} pacjentów — nie usuwam`)
    const f = ok(await sb.from("protocol_phases").select("id").in("protocol_id", l.protocols), "fazy")
    if (f.length) ok(await sb.from("protocol_phase_content").delete().in("phase_id", f.map((x) => x.id)), "treści")
    ok(await sb.from("protocol_supplements").delete().in("protocol_id", l.protocols), "suple")
    ok(await sb.from("protocol_phases").delete().in("protocol_id", l.protocols), "fazy")
    ok(await sb.from("rehabilitation_protocols").delete().in("id", l.protocols), "protokoły")
  }
  if (l.templates.length) {
    const uzyte = ok(await sb.from("patient_programs").select("id").in("template_id", l.templates), "programy")
    if (uzyte.length) throw new Error(`Szablon ma już ${uzyte.length} programów — nie usuwam`)
    ok(await sb.from("program_template_surveys").delete().in("template_id", l.templates), "ankiety")
    ok(await sb.from("program_template_items").delete().in("template_id", l.templates), "pozycje")
    ok(await sb.from("program_templates").delete().in("id", l.templates), "szablony")
  }
}
if (process.argv.includes("--rollback")) {
  await usun(JSON.parse(readFileSync(LOG, "utf8")))
  renameSync(LOG, LOG.replace(".json", `.cofniete-${Date.now()}.json`))
  console.log("cofnięto"); process.exit(0)
}

const ALARM = `⚠️ PILNIE SKONTAKTUJ SIĘ ZE SZPITALEM LUB LEKARZEM:
• Gorączka, wyciek lub narastające zaczerwienienie rany
• Silny ból, który nie słabnie po lekach
• Drętwienie lub osłabienie ręki, które nie mija po ustąpieniu znieczulenia
• Obrzęk i ból łydki albo całej ręki; przy duszności lub bólu w klatce dzwoń pod 112`
const OPERATOR = "• Zalecenia operatora z karty wypisowej są zawsze ważniejsze niż ten plan"
const UTRZ_INTRO = "Najtrudniejsze za Tobą. Teraz krótki zestaw 2× w tygodniu utrzymuje siłę i zakres ruchu, które udało się odbudować. Pełny powrót do formy po operacji barku może trwać wiele miesięcy, więc nie zniechęcaj się, jeśli coś jeszcze ciągnie."
const UTRZ_CELE = "Utrzymanie siły i zakresu ruchu\nStopniowy powrót do sportu i ciężkiej pracy\nSamodzielna aktywność na co dzień"
const utrzRules = (n, extra) => `ZASADY fazy utrzymania:
• 2 sesje w tygodniu, w dowolne dni, plus codzienna aktywność
• Opór zwiększaj małymi krokami, tylko gdy następnego dnia bark nie boli bardziej
${extra}

KIEDY WRÓCIĆ DO FAZY ${n} / NAPISAĆ DO FIZJOTERAPEUTY:
• Ból > 3/10 utrzymuje się dłużej niż 2 tygodnie
• Nagły spadek siły lub zakresu ruchu
• Planujesz start w zawodach lub ciężką pracę nad głową`

// Skróty: [ćwiczenie, serie, powtórzenia, sekundy, notatka]
const PILKA = "Ściskanie piłki", LOKIEC = "Zginanie i prostowanie łokcia — ramię przy tułowiu", NADG = "Kręgi nadgarstka (Wrist Circles)"
const ODDECH = "Oddech przeponowo-piersiowy", SPACER = "Spacer/Aktywność aerobowa", LOPATKA = "Ustawienie łopatki — shrug + retraction"
const WAHADLO = "Wahadło Codmana (Codman Pendulum)", WSPOM = "Aktywny wspomagany zakres ruchu — unoszenie", ERKIJ = "Rotacja zewnętrzna bierna (kij/parasol)"
const UDFB = "U-D-F-B: góra, dół, przód, tył", ERIZO = "Izometryczne wzmocnienie stożka rotatorów — ER", IRIZO = "IR izometryczna przy ścianie"
const SLIZGI = "Ślizgi łokciem po ścianie", ROZSUW = "Rozsuwanie łopatek przy ścianie", WIOSLO = "Wiosłowanie z gumą (Rowing)"
const WYPROST = "Wyprost ramion w tył z gumą", ROT = "Rotacje z łokciem przy tułowiu", IRG = "Rotacja wewnętrzna z gumą"
const ZAPLECY = "Rozciąganie rotacji wewnętrznej (ręka za plecami)", TYLNA = "Rozciąganie kapsułki tylnej (Cross-body stretch)"
const FLY = "Reverse fly w klęku podpartym", WIOSK = "Wiosłowanie w klęku podpartym", PROTR = "Protrakcje łopatki z gumą"
const PLOP = "Pompka łopatkowa", WZNOS = "Wznos ramienia w przód z gumą", PNF = "Diagonale PNF z gumą — wzorzec D2 flexion"
const ER90 = "Oporowana rotacja zewnętrzna w odwiedzeniu 90°", PRESS = "Overhead Press", POMPKA = "Pompka", DRAZEK = "Ściąganie drążka z gumą"
const RZUTY = "Plyometria barku (rzuty piłką lekarską z rotacją)", PROP = "Propriocepcja barku"

const NOTA_LOP = "Ręka zwisa luźno lub leży w temblaku. Rób tylko mały ruch łopatek: lekko w górę, do tyłu i w dół. Bark się nie rusza."
const NOTA_LOKIEC = "Ramię przy tułowiu, ruszasz tylko łokciem. Nie rób, jeśli operator zszywał lub przeszczepiał biceps — wtedy zapytaj, kiedy zacząć."
const NOTA_UTRZ = [
  [ROT, 3, 15, null, "Obie strony. Ostatnie powtórzenia mają być wymagające, ale bez bólu."],
  [ER90, 3, 12, null, "Lekka guma. Łopatka stabilna, bez unoszenia barku do ucha."],
  [WIOSLO, 3, 12, null, null],
  [PRESS, 3, 10, null, "Zacznij od lekkiego ciężaru. Zatrzymaj się tam, gdzie zaczyna się ból."],
  [POMPKA, 3, 10, null, "Zacznij przy ścianie lub blacie, potem na kolanach, na końcu na podłodze."],
]

const P = [
{
  name: "Po Artroskopii Barku — Odbarczenie Podbarkowe (bez szycia ścięgna)", total: 24, short: "Artroskopia barku, odbarczenie",
  indication: "Stan po artroskopowym odbarczeniu podbarkowym (akromioplastyka, usunięcie kaletki, oczyszczenie stawu), także z resekcją końca obojczyka. NIE stosować, gdy podczas tej samej operacji szyto stożek rotatorów, obrąbek lub biceps — wtedy wybierz protokół dla tej operacji.",
  description: "Ścięgno nie było szyte, więc ruch zaczyna się od pierwszych dni. Najpierw zakres ruchu (ok. 6 tygodni), potem siła. Podstawa: wytyczne RJAH NHS (2024) i Hospital for Special Surgery (2024). Terminy są orientacyjne, o przejściu decydują kryteria. Po resekcji końca obojczyka przez 8 tygodni bez ruchu ręki w poprzek klatki piersiowej.",
  supl: "gojenie tkanek po zabiegu",
  fazy: [
    { n: "Faza 1 — Po szpitalu: ochrona i pierwszy ruch (tyg. 0–2)", w: 2, s: 7,
      goals: "Zmniejszenie bólu i obrzęku\nWczesny, bezbolesny ruch barku\nOdstawienie temblaka",
      intro: "Operacja usunęła to, co drażniło ścięgna, ale samo ścięgno nie było szyte. Dlatego bark można i trzeba delikatnie ruszać od pierwszych dni. Temblak służy tylko wygodzie i zwykle odkładasz go w ciągu kilku dni do 2 tygodni. Zimny okład przez ręcznik, 10–15 minut kilka razy dziennie, zmniejsza ból.",
      rules: `${OPERATOR}
• Ćwicz w zakresie bez bólu, krótko, 2–3× dziennie

🚫 Unikaj w tej fazie
• Sięgania nad głowę i za plecy
• Dźwigania i spania na operowanym barku
• Pozycji „do rzutu” (ręka w bok i odwiedziona do tyłu) przez 8 tygodni
• Po resekcji końca obojczyka: ruchu ręki w poprzek klatki przez 8 tygodni

${ALARM}

KRYTERIA PRZEJŚCIA DO FAZY 2:
• Chodzisz bez temblaka
• Ćwiczenia wspomagane bez nasilenia bólu
• Rana czysta i sucha`,
      ex: [
        [WAHADLO, 2, 12, null, "2–3× dziennie. Ręka luźna, ruch robi tułów."],
        [WSPOM, 2, 10, null, "Zdrowa ręka prowadzi operowaną. Tylko tak wysoko, jak nie boli."],
        [ERKIJ, 2, 10, null, "Wałek pod łokciem. Kij delikatnie wypycha dłoń na zewnątrz, bez bólu."],
        [ERIZO, 2, 5, 5, "Napnij 20–30% siły, bez ruchu i bez bólu."],
        [UDFB, 2, 5, null, "Mały zakres, ręka opuszczona wzdłuż ciała."],
        [LOKIEC, 2, 10, null, "Zapobiega sztywności łokcia po temblaku."],
        [PILKA, 2, 15, null, "Zmniejsza obrzęk dłoni."],
      ] },
    { n: "Faza 2 — Odzyskanie pełnego ruchu (tyg. 3–6)", w: 4, s: 5,
      goals: "Pełny czynny zakres ruchu do ok. 6. tygodnia\nPrawidłowa praca łopatki\nPierwsze lekkie obciążenie",
      intro: "Teraz najważniejszy jest zakres ruchu. Siła przyjdzie później. Lepiej ćwiczyć regularnie i spokojnie niż rzadko i mocno, bo zbyt duże obciążenie w tym czasie wywołuje stan zapalny i cofa postęp.",
      rules: `${OPERATOR}
• Ból podczas ćwiczenia maks. 3/10 i bez nasilenia następnego dnia
• Praca siedząca zwykle po 2–3 tygodniach; za kierownicę dopiero, gdy pewnie kręcisz kierownicą i nagle zahamujesz bez bólu
• Bez ciężkiego dźwigania i pracy powyżej barku do 6. tygodnia
• Nadal bez pozycji „do rzutu” (do 8. tygodnia)

KRYTERIA PRZEJŚCIA DO FAZY 3:
• Pełny czynny zakres ruchu
• Unosisz rękę bez podciągania barku do ucha
• Codzienne czynności bez bólu`,
      ex: [
        [WSPOM, 2, 10, null, "Zwiększaj zakres co kilka dni, aż do pełnego uniesienia."],
        [ERKIJ, 2, 10, null, "Zatrzymaj 5 sekund na końcu ruchu, bez bólu."],
        [SLIZGI, 2, 10, null, "Dłoń może lekko dotykać ściany. Bark z dala od ucha."],
        [ROZSUW, 2, 12, null, "Łokcie proste, ruszają się tylko łopatki."],
        [WIOSLO, 2, 12, null, "Lekka guma. Łokcie nie dalej niż linia tułowia."],
        [WYPROST, 2, 12, null, "Lekka guma. Dłonie zatrzymaj przy biodrach, nie dalej do tyłu."],
        [ROT, 2, 12, null, "Dopiero od 5. tygodnia, najlżejsza guma. Wcześniej pomiń."],
        [ZAPLECY, 2, null, 20, "Dopiero od 4. tygodnia, bardzo delikatnie."],
      ] },
    { n: "Faza 3 — Odbudowa siły (tyg. 7–12)", w: 6, s: 3,
      goals: "Siła stożka rotatorów i mięśni łopatki\nKontrola barku w pełnym zakresie\nPowrót do pracy fizycznej",
      intro: "Zakres ruchu wrócił, więc czas odbudować siłę. Po trzech miesiącach większość osób czuje wyraźną poprawę, ale pełna sprawność może wracać 6–9 miesięcy.",
      rules: `• 3× w tygodniu, dzień przerwy między treningami
• Ból maks. 3/10, bez nasilenia następnego dnia
• Diagonale z gumą dopiero od 9. tygodnia
• Praca fizyczna zwykle między 6. a 12. tygodniem, sporty rakietowe od 12. tygodnia

KRYTERIA PRZEJŚCIA DO FAZY 4:
• Pełny, bezbolesny zakres ruchu
• Siła operowanej ręki podobna do zdrowej (ocena w gabinecie)
• Codzienne czynności i praca bez bólu`,
      ex: [
        [ROT, 3, 15, null, "Wałek pod pachą, łopatka nieruchoma."],
        [IRG, 3, 15, null, null],
        [WIOSK, 3, 10, null, "Lekki ciężar 1–2 kg."],
        [FLY, 3, 10, null, "Zacznij bez ciężaru, potem 1–2 kg."],
        [PROTR, 3, 12, null, null],
        [WZNOS, 3, 10, null, "Do wysokości barku, wyżej tylko bez bólu."],
        [PLOP, 3, 10, null, "Zacznij przy ścianie, potem na kolanach."],
        [PNF, 2, 12, null, "Dopiero od 9. tygodnia. Lekka guma."],
      ] },
    { n: "Faza 4 — Powrót do sportu i utrzymanie", w: 12, s: 2, goals: UTRZ_CELE, intro: UTRZ_INTRO,
      rules: utrzRules(3, "• Do ruchów nad głową i rzutów wracaj stopniowo, zaczynając od połowy dawnej intensywności"),
      ex: [...NOTA_UTRZ, [DRAZEK, 3, 10, null, null]] },
  ],
},
{
  name: "Po Artroskopii Barku — Szycie Stożka Rotatorów", total: 36, short: "Artroskopia barku, szycie stożka",
  indication: "Stan po artroskopowym szyciu małego lub średniego zerwania stożka rotatorów (do ok. 3 cm, jedno ścięgno). Duże i masywne zerwania, słaba jakość ścięgna lub szycie kilku ścięgien: wolniejszy schemat, patrz opis.",
  description: "Ścięgno musi się przyrosnąć do kości, dlatego przez 6 tygodni ręka nie pracuje sama, a trening siły stożka zaczyna się nie wcześniej niż w 13. tygodniu i za zgodą operatora. Podstawa: Mass General Brigham (małe i średnie zerwania) oraz konsensus ASSET z 2016 r. (2 tygodnie ścisłego unieruchomienia, tyg. 2–6 chroniony ruch bierny, siła od ok. 12. tygodnia).\n\nDUŻE I MASYWNE ZERWANIA (>3 cm lub >1 ścięgno) — wolniej, według Mass General Brigham: temblak 6 tygodni bez ruchu barku, ruch bierny od 6. tygodnia, wspomagany od 10., czynny i lekka izometria od 14., opór od 18. tygodnia. Nie przechodź do kolejnej fazy według kalendarza tego protokołu.\n\nSZYCIE MIĘŚNIA PODŁOPATKOWEGO: ograniczona rotacja zewnętrzna i bez ściągania łopatek do 7. tygodnia. TENODEZA BICEPSA: bez czynnego zginania łokcia, dopóki operator nie pozwoli.",
  supl: "gojenie zszytego ścięgna",
  fazy: [
    { n: "Faza 1 — Po szpitalu: ochrona szycia (tyg. 0–3)", w: 3, s: 7,
      goals: "Ochrona zszytego ścięgna\nZmniejszenie bólu i obrzęku\nSprawny łokieć, nadgarstek i dłoń",
      intro: "Ścięgno zostało przyszyte do kości i teraz musi do niej przyrosnąć. Szew trzyma, ale sam bark nie może jeszcze pracować, nawet jeśli mało boli. Brak bólu nie znaczy, że ścięgno jest wygojone. Temblak z poduszką nosisz w dzień i w nocy, zdejmujesz do mycia i ćwiczeń. Bark porusza w tym czasie tylko fizjoterapeuta.",
      rules: `${OPERATOR}
• Temblak w dzień i w nocy
• Śpij półsiedząco lub na plecach, z poduszką pod łokciem

🚫 BEZWZGLĘDNIE NIE
• Nie unoś operowanej ręki o własnych siłach, także przy ubieraniu
• Nie podnoś niczego, nawet kubka
• Nie podpieraj się na tej ręce, nie pchaj i nie ciągnij
• Nie sięgaj nad głowę ani za plecy
• Nie prowadź samochodu w temblaku

${ALARM}

KRYTERIA PRZEJŚCIA DO FAZY 2:
• Minęły co najmniej 3 tygodnie i operator nie zgłasza zastrzeżeń
• Fizjoterapeuta biernie unosi rękę do 90° i rotuje na zewnątrz do 20° (ocena w gabinecie)
• Ból i obrzęk pod kontrolą`,
      ex: [
        [PILKA, 3, 10, null, "3× dziennie, ręka w temblaku. Nie rób, jeśli budzi ból w barku."],
        [NADG, 2, 10, null, "3× dziennie, przedramię podparte."],
        [LOKIEC, 2, 10, null, NOTA_LOKIEC],
        [LOPATKA, 2, 10, null, `Dopiero od 2. tygodnia. ${NOTA_LOP} Pomiń po szyciu mięśnia podłopatkowego lub obłego mniejszego.`],
        [ODDECH, 2, 10, null, "Rozluźnia kark, który napina się od temblaka."],
        [SPACER, 1, null, 900, "Codziennie, w temblaku, po równym terenie."],
      ] },
    { n: "Faza 2 — Ruch wspomagany (tyg. 4–6)", w: 3, s: 7,
      goals: "Dalsza ochrona szycia\nZapobieganie sztywności barku\nRuch z pomocą zdrowej ręki",
      intro: "Ścięgno nadal się goi, ale bark potrzebuje delikatnego ruchu, żeby nie zesztywniał. Całą pracę wykonuje zdrowa ręka, operowana jest tylko pasażerem. Jeśli czujesz, że bark sam się napina, zmniejsz zakres.",
      rules: `${OPERATOR}
• Temblak nadal w dzień i w nocy, do końca 6. tygodnia
• Unoszenie najwyżej do 90°, rotacja na zewnątrz najwyżej do 20°

🚫 NADAL NIE
• Bez samodzielnego unoszenia ręki
• Bez podnoszenia przedmiotów i podpierania się
• Bez sięgania za plecy

NAPISZ DO MNIE, gdy poczujesz nagły trzask, ostry ból lub nagłe osłabienie barku.

KRYTERIA PRZEJŚCIA DO FAZY 3:
• Minęło 6 tygodni i operator pozwolił odłożyć temblak
• Unoszenie z pomocą do 90° bez podciągania barku
• Ból ≤ 3/10`,
      ex: [
        [WAHADLO, 2, 12, null, "Ręka całkowicie luźna, małe kółka. Ruch robi tułów, nie bark."],
        [WSPOM, 2, 10, null, "Tylko do 90° (dłoń nad barkiem). Całą pracę robi zdrowa ręka."],
        [ERKIJ, 2, 10, null, "Najwyżej do 20°, wałek pod łokciem. Po szyciu mięśnia podłopatkowego tylko za zgodą operatora."],
        [LOPATKA, 2, 10, null, `${NOTA_LOP} Pomiń po szyciu mięśnia podłopatkowego lub obłego mniejszego.`],
        [LOKIEC, 2, 10, null, NOTA_LOKIEC],
        [PILKA, 3, 10, null, null],
      ] },
    { n: "Faza 3 — Ruch czynny (tyg. 7–12)", w: 6, s: 5,
      goals: "Samodzielne unoszenie ręki bez kompensacji\nPełny zakres ruchu do 12. tygodnia\nAktywacja mięśni łopatki",
      intro: "Temblak odkładasz i bark zaczyna pracować sam, ale tylko z ciężarem własnej ręki. Ścięgno jest już przyrośnięte, lecz wciąż słabe. Gumy w tej fazie służą łopatce, a nie zszytemu ścięgnu, dlatego mają być naprawdę lekkie.",
      rules: `${OPERATOR}
• Nie podnoś nic cięższego niż ok. 4 kg i nic na wyprostowanej ręce
• Tygodnie 7–8: unoszenie do 120°, rotacja zewnętrzna do 30°
• Tygodnie 9–10: unoszenie do 155°, rotacja zewnętrzna do 45°
• Tygodnie 11–12: do pełnego zakresu, bez forsowania
• Jeśli bark podjeżdża do ucha, zmniejsz zakres

KRYTERIA PRZEJŚCIA DO FAZY 4:
• Minęło 12 tygodni i operator zgodził się na trening siły
• Pełny, bezbolesny zakres ruchu biernego i czynnego
• Unoszenie bez podciągania barku do ucha
• Ból ≤ 1/10`,
      ex: [
        [WSPOM, 2, 10, null, "Tygodnie 7–8 do 120°, potem wyżej. Stopniowo zmniejszaj pomoc zdrowej ręki."],
        [ERKIJ, 2, 10, null, "Do 30° w tygodniach 7–8, do 45° w 9–10."],
        [SLIZGI, 2, 10, null, "Od 9. tygodnia. Dłoń opiera się o ścianę i odciąża bark."],
        [WIOSLO, 2, 12, null, "Najlżejsza guma. Łokcie przy tułowiu, nie dalej niż jego linia."],
        [WYPROST, 2, 12, null, "Najlżejsza guma. Dłonie zatrzymaj przy biodrach."],
        [PROTR, 2, 12, null, "Od 9. tygodnia, najlżejsza guma."],
        [ROZSUW, 2, 10, null, "Od 9. tygodnia. Stań blisko ściany, żeby obciążenie było małe."],
        [TYLNA, 2, null, 20, "Dopiero od 11. tygodnia, delikatnie i bez bólu."],
      ] },
    { n: "Faza 4 — Odbudowa siły (tyg. 13–24)", w: 12, s: 3,
      goals: "Siła stożka rotatorów\nStabilna łopatka przy obciążeniu\nPowrót do pracy i codziennych obowiązków",
      intro: "Ścięgno jest na tyle mocne, że może zacząć pracować z oporem. Zaczynasz od napięć bez ruchu, potem lekka guma. Opór dokładaj powoli, bo ścięgno wzmacnia się wolniej niż mięsień.",
      rules: `• Start tylko po zgodzie operatora
• 3× w tygodniu, dzień przerwy między treningami
• Ból maks. 2/10, bez nasilenia następnego dnia

🚫 Unikaj
• Unoszenia ciężaru bokiem na prostej ręce
• Unoszenia ręki z kciukiem w dół
• Szarpania, rzucania i nagłych ruchów

ZANIM ZACZNIESZ DRUGĄ POŁOWĘ FAZY:
• Rotacje z gumą 3 × 15 bez bólu
• Wznos ręki do wysokości barku bez podciągania łopatki

KRYTERIA PRZEJŚCIA DO FAZY 5:
• Siła rotacji co najmniej 85% zdrowej strony (pomiar w gabinecie)
• Pełny, bezbolesny zakres ruchu
• Równa praca obu łopatek
• Zgoda operatora na pełne obciążenia`,
      ex: [
        [ERIZO, 3, 5, 10, "Tygodnie 13–14, napięcie do 50% siły. Potem zastąp je rotacją z gumą."],
        [ROT, 3, 15, null, "Od 15. tygodnia, najlżejsza guma. Wałek pod pachą."],
        [IRG, 3, 15, null, "Od 15. tygodnia, najlżejsza guma. Po szyciu mięśnia podłopatkowego zapytaj, kiedy zacząć."],
        [WIOSK, 3, 10, null, "Zacznij bez ciężaru, potem do 1–2 kg."],
        [FLY, 2, 10, null, "Zacznij bez ciężaru, w małym zakresie."],
        [WZNOS, 2, 10, null, "Od 17. tygodnia, kciuk w górę, do wysokości barku."],
        [PLOP, 3, 10, null, "Przy ścianie, po kilku tygodniach na kolanach."],
        [PNF, 2, 12, null, "Dopiero od 19. tygodnia. Lekka guma."],
      ] },
    { n: "Faza 5 — Powrót do sportu i utrzymanie", w: 12, s: 2, goals: UTRZ_CELE, intro: UTRZ_INTRO,
      rules: utrzRules(4, "• Pompki, wyciskanie i sport nad głową tylko po zgodzie operatora; ciężary zwiększaj co 1–2 tygodnie"),
      ex: [...NOTA_UTRZ, [PNF, 3, 12, null, null]] },
  ],
},
{
  name: "Po Artroskopii Barku — Stabilizacja (Bankart)", total: 36, short: "Artroskopia barku, Bankart",
  indication: "Stan po artroskopowej stabilizacji przedniej barku (naprawa obrąbka metodą Bankarta) po zwichnięciach. Nie dla operacji Latarjeta ani stabilizacji tylnej — tam obowiązują inne ograniczenia.",
  description: "Naprawiony obrąbek i torebkę najbardziej rozciąga rotacja zewnętrzna, więc jej zakres odzyskuje się stopniowo i nigdy na siłę. Podstawa: wytyczne Hospital for Special Surgery dla stabilizacji przedniej (2023). Trening rzutowy i sporty kontaktowe nie wcześniej niż po ok. 5 miesiącach. Przy jednoczesnej tenodezie bicepsa: 8 tygodni bez wzmacniania bicepsa.",
  supl: "gojenie obrąbka i torebki stawowej",
  fazy: [
    { n: "Faza 1 — Po szpitalu: ochrona stawu (tyg. 0–3)", w: 3, s: 7,
      goals: "Ochrona naprawionego obrąbka\nZmniejszenie bólu i obrzęku\nSprawny łokieć, nadgarstek i dłoń",
      intro: "Operator przymocował oderwany obrąbek, czyli „kołnierz”, który trzyma głowę kości w panewce. Przez pierwsze tygodnie musi się przygoić, dlatego ręka odpoczywa w temblaku. Najgroźniejszy jest teraz ruch ręki na zewnątrz i do tyłu.",
      rules: `${OPERATOR}
• Temblak przez 3 tygodnie, zdejmujesz go do mycia i ćwiczeń

🚫 BEZWZGLĘDNIE NIE
• Nie obracaj ręki na zewnątrz poza pozycję „dłoń na wprost”
• Nie odwodź ręki w bok i do tyłu (sięganie po pas, na tylne siedzenie, zakładanie kurtki od tej ręki)
• Nie podpieraj się na tej ręce i niczego nie dźwigaj
• Nie prowadź samochodu w temblaku

${ALARM}
• Uczucie „wyskoczenia” barku lub nagła deformacja

KRYTERIA PRZEJŚCIA DO FAZY 2:
• Minęły 3 tygodnie i operator pozwolił odłożyć temblak
• Ból w spoczynku wyraźnie mniejszy
• Unoszenie z pomocą do 90° bez bólu`,
      ex: [
        [PILKA, 3, 10, null, "3× dziennie, ręka w temblaku."],
        [NADG, 2, 10, null, "3× dziennie, przedramię podparte."],
        [LOKIEC, 2, 10, null, `Od 2. tygodnia. ${NOTA_LOKIEC}`],
        [LOPATKA, 2, 10, null, `Od 2. tygodnia. ${NOTA_LOP}`],
        [WSPOM, 2, 10, null, "Dopiero od 2. tygodnia i tylko do 90°. Pracuje zdrowa ręka, łokieć lekko z przodu."],
        [SPACER, 1, null, 900, "Codziennie, w temblaku, po równym terenie."],
      ] },
    { n: "Faza 2 — Kontrolowany ruch i aktywacja (tyg. 4–6)", w: 3, s: 5,
      goals: "Stopniowe odzyskanie zakresu ruchu\nAktywacja stożka rotatorów i łopatki\nDalsza ochrona przodu barku",
      intro: "Odkładasz temblak i zaczynasz pracę mięśni, które będą nowym zabezpieczeniem barku. Zakres ruchu wraca krok po kroku. Nie ścigaj się ze zdrową ręką, bo zbyt szybko odzyskana rotacja zewnętrzna może rozciągnąć naprawę.",
      rules: `${OPERATOR}
• Tydzień 4: unoszenie do 100°, rotacja zewnętrzna do 20°
• Tygodnie 5–6: unoszenie do 120–145°, rotacja zewnętrzna do 40°, tylko jeśli przychodzi bez oporu
• Niczego nie dociągaj na siłę

🚫 NADAL NIE
• Bez pozycji „do rzutu” (ręka w bok i odchylona do tyłu)
• Bez podpierania się i dźwigania

KRYTERIA PRZEJŚCIA DO FAZY 3:
• Brak bólu w spoczynku
• Unoszenie do 120° i rotacja zewnętrzna do 45° (ocena w gabinecie)
• Ćwiczenia z gumą i napięcia bez dyskomfortu`,
      ex: [
        [WSPOM, 2, 10, null, "W 4. tygodniu do 100°, potem do 120–145°."],
        [ERKIJ, 2, 10, null, "W 4. tygodniu do 20°, w 5–6 do 40°. Nigdy na siłę."],
        [ERIZO, 3, 5, 10, "Napięcie 30–50% siły, bez ruchu i bez bólu."],
        [IRIZO, 3, 5, 10, "Napięcie 30–50% siły, łokieć przy tułowiu."],
        [WIOSLO, 2, 12, null, "Lekka guma. Łokcie nie dalej niż linia tułowia."],
        [WYPROST, 2, 12, null, "Lekka guma. Dłonie zatrzymaj przy biodrach, nie dalej do tyłu."],
        [PROTR, 2, 12, null, "Od 5. tygodnia, lekka guma."],
      ] },
    { n: "Faza 3 — Pełny ruch i siła (tyg. 7–15)", w: 9, s: 3,
      goals: "Pełny czynny zakres ruchu\nSiła i wytrzymałość stożka oraz łopatki\nPewność w codziennych ruchach",
      intro: "Obrąbek jest już przygojony, a stabilność coraz bardziej zależy od mięśni. Zakres ruchu powinien wrócić w całości mniej więcej do 12. tygodnia, najpóźniej ustawienie ręki do rzutu.",
      rules: `• 3× w tygodniu, dzień przerwy między treningami
• Unoszenie do 160–180° około 7.–9. tygodnia
• Rotacja zewnętrzna przy ręce odwiedzionej w bok: w 7. tygodniu najwyżej do 30°, potem stopniowo dalej
• Żadnego wymuszonego rozciągania przodu barku
• Bez sportów kontaktowych, rzucania i zwisów na drążku
• Uczucie niepewności lub „uciekania” barku: przerwij ćwiczenie i napisz do mnie

KRYTERIA PRZEJŚCIA DO FAZY 4:
• Pełny czynny zakres ruchu
• Dobra siła poniżej wysokości barku (ocena w gabinecie)
• Brak uczucia niestabilności na co dzień`,
      ex: [
        [ROT, 3, 15, null, "Wałek pod pachą, łopatka nieruchoma."],
        [IRG, 3, 15, null, null],
        [SLIZGI, 2, 10, null, "Prowadź łokieć lekko z przodu. Bez wypychania klatki do przodu."],
        [WIOSK, 3, 10, null, "Lekki ciężar 1–2 kg, łokieć do linii tułowia."],
        [FLY, 3, 10, null, "Ramię najwyżej do wysokości tułowia, nie dalej do tyłu."],
        [PLOP, 3, 10, null, "Zacznij przy ścianie, potem na czworakach."],
        [WZNOS, 3, 10, null, "Kciuk w górę, do wysokości barku, potem wyżej."],
        [ER90, 2, 12, null, "Dopiero od 11. tygodnia, najlżejsza guma i zakres bez obawy."],
      ] },
    { n: "Faza 4 — Przygotowanie do sportu (tyg. 16–24)", w: 9, s: 3,
      goals: "Siła w pozycjach nad głową\nSzybkość i kontrola lądowania obciążenia\nGotowość do treningu sportowego",
      intro: "Bark ma pełny ruch i dobrą siłę. Teraz uczy się szybkich i nieprzewidywalnych obciążeń, bo właśnie w takich sytuacjach dochodzi do zwichnięć.",
      rules: `• Ćwiczenia dynamiczne tylko bez bólu i bez uczucia niestabilności
• Rzuty zaczynaj oburącz sprzed klatki, potem znad głowy, na końcu jedną ręką
• Trening sportowy od ok. 5. miesiąca, sporty kontaktowe po zgodzie operatora

KRYTERIA PRZEJŚCIA DO FAZY 5:
• Pełna siła poniżej wysokości barku (ocena w gabinecie)
• Rzuty i podpory bez objawów
• Brak lęku przed ustawieniem ręki do rzutu`,
      ex: [
        [ER90, 3, 12, null, "Wolny powrót, 3 sekundy."],
        [PNF, 3, 12, null, null],
        [POMPKA, 3, 10, null, "Od blatu przez kolana do podłogi. Klatka nie schodzi poniżej łokci."],
        [PRESS, 3, 10, null, "Lekki ciężar, łokcie lekko z przodu."],
        [PROP, 3, null, 20, "Zacznij z kolanami na podłodze."],
        [RZUTY, 3, 8, null, "Najpierw lekka piłka i rzut oburącz sprzed klatki."],
        [WIOSLO, 3, 12, null, null],
      ] },
    { n: "Faza 5 — Powrót do sportu i utrzymanie", w: 12, s: 2, goals: UTRZ_CELE, intro: UTRZ_INTRO,
      rules: utrzRules(4, "• Do sportu kontaktowego i rzutów wracaj etapami, po zgodzie operatora\n• Uczucie „wyskakiwania” barku: przerwij sport i zgłoś się na wizytę"),
      ex: [...NOTA_UTRZ, [PNF, 3, 12, null, null]] },
  ],
}]

// --- kontrola ---
const nazwy = [...new Set(P.flatMap((p) => p.fazy.flatMap((f) => f.ex.map((e) => e[0]))))]
const cw = ok(await sb.from("exercises").select("id,name,animated_gif_url,video_url,thumbnail_url").in("name", nazwy), "ćwiczenia")
const E = new Map()
for (const e of cw) { if (E.has(e.name)) throw new Error("Dubel nazwy: " + e.name); E.set(e.name, e) }
const brak = nazwy.filter((n) => !E.has(n)); if (brak.length) throw new Error("Brak w bazie: " + brak.join(", "))
const moje = (n) => /fizjofy|exercise-media\/(loops|posters)/.test(`${E.get(n).animated_gif_url} ${E.get(n).video_url} ${E.get(n).thumbnail_url}`)
for (const p of P) {
  const suma = p.fazy.reduce((a, f) => a + f.w, 0); if (suma !== p.total) throw new Error(`${p.name}: ${suma} ≠ ${p.total}`)
  console.log(`\n${p.name} (${p.total} tyg.)`)
  for (const f of p.fazy) {
    if (new Set(f.ex.map((e) => e[0])).size !== f.ex.length) throw new Error("Dubel w fazie: " + f.n)
    console.log(`  ${f.n} — ${f.ex.length} ćw., Twoje: ${f.ex.filter((e) => moje(e[0])).length}`)
  }
}
console.log("\nPhysitrack:", nazwy.filter((n) => !moje(n)).join(" · "))
const S = new Map(ok(await sb.from("supplements").select("id,name").in("name", ["BICAPS collagen", "BICAPS C 1000", "BICAPS D3 2000", "BICAPS mag B6"]), "suple").map((s) => [s.name, s.id]))
if (S.size !== 4) throw new Error("Brak suplementu: " + [...S.keys()])
const [spadi] = ok(await sb.from("surveys").select("id").ilike("name", "SPADI%"), "SPADI")
const juz = ok(await sb.from("rehabilitation_protocols").select("name").in("name", P.map((p) => p.name)), "istniejące")
if (juz.length) throw new Error("Protokół już istnieje")
if (!process.argv.includes("--apply")) { console.log("\nPróba OK. Zapis: --apply"); process.exit(0) }
if (existsSync(LOG)) throw new Error("Istnieje log — najpierw --rollback")

const log = { protocols: [], templates: [] }
try {
  for (const p of P) {
    const pr = ok(await sb.from("rehabilitation_protocols").insert({ practitioner_id: PRACT, name: p.name, description: p.description, indication: p.indication, total_weeks: p.total, body_part: "Bark", is_public: false }).select("id").single(), p.name)
    log.protocols.push(pr.id)
    for (const [i, f] of p.fazy.entries()) {
      const t = ok(await sb.from("program_templates").insert({ practitioner_id: PRACT, name: `${p.short} — F${i + 1}: ${f.n.replace(/^Faza \d+ — /, "")}`, body_part: "Bark", duration_weeks: f.w, sessions_per_week: f.s, is_public: false }).select("id").single(), f.n)
      log.templates.push(t.id)
      ok(await sb.from("program_template_items").insert(f.ex.map(([n, sets, reps, sec, notes], k) => ({ template_id: t.id, exercise_id: E.get(n).id, order: k + 1, sets, reps, duration_seconds: sec, rest_seconds: 60, notes }))), "pozycje")
      const ph = ok(await sb.from("protocol_phases").insert({ protocol_id: pr.id, order: i + 1, name: f.n, goals: f.goals, duration_weeks: f.w, template_id: t.id, patient_intro: f.intro, rules: f.rules }).select("id").single(), "faza")
      if (i === 0 || i === p.fazy.length - 1) {
        ok(await sb.from("protocol_phase_content").insert({ phase_id: ph.id, content_id: null, survey_id: spadi.id, order: 0 }), "SPADI faza")
        ok(await sb.from("program_template_surveys").insert({ template_id: t.id, survey_id: spadi.id, schedule: "on_start", order: 1 }), "SPADI szablon")
      }
    }
    ok(await sb.from("protocol_supplements").insert([
      ["BICAPS collagen", `Wsparcie regeneracji: ${p.supl}`],
      ["BICAPS C 1000", "Witamina C bierze udział w tworzeniu kolagenu, potrzebnego do gojenia"],
      ["BICAPS D3 2000", "Wsparcie mięśni i kości w czasie mniejszej aktywności"],
      ["BICAPS mag B6", "Wsparcie pracy mięśni, pomocny przy napiętym karku po temblaku"],
    ].map(([n, notes]) => ({ protocol_id: pr.id, supplement_id: S.get(n), notes }))), "suple")
  }
} catch (e) { await usun(log); throw e }
writeFileSync(LOG, JSON.stringify({ created_at: new Date().toISOString(), ...log }, null, 1))
console.log(`\n✓ ${log.protocols.length} protokoły, ${log.templates.length} szablonów. Id: ${LOG}`)
