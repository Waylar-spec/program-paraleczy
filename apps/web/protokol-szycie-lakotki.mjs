// Protokół po artroskopowym szyciu łąkotki (dotąd był tylko dla leczenia zachowawczego i meniscektomii).
//   node --env-file=.env.local protokol-szycie-lakotki.mjs [--apply | --rollback]
// Podstawa: Mass General Brigham (Rehabilitation Protocol for Arthroscopic Meniscal Repair, rew. 4/2021),
// HSS Knee Meniscus Repair Post-Operative Guidelines (2021–2023), RJAH NHS Meniscal Repair Rehab Guide (2020).
// Id utworzonych wierszy: docs/audyt/szycie-lakotki-utworzone.json
import { createClient } from "@supabase/supabase-js"
import { existsSync, readFileSync, renameSync, writeFileSync } from "node:fs"
import { fileURLToPath } from "node:url"

const LOG = fileURLToPath(new URL("../../docs/audyt/szycie-lakotki-utworzone.json", import.meta.url))
const PRACT = "9aa0657a-af0d-4225-af22-9b0610dc00c2"
const STARY = "Łąkotka (Leczenie Zachowawcze / Post-op Meniscektomia)"
const NAZWA = "Po Artroskopii Kolana — Szycie Łąkotki"
const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } })
const ok = ({ data, error }, co) => { if (error) throw new Error(`${co}: ${error.message}`); return data }

async function usun(l) {
  if (l.protocol) {
    if (ok(await sb.from("patient_protocols").select("id").eq("protocol_id", l.protocol), "pacjenci").length) throw new Error("Protokół ma już pacjentów — nie usuwam")
    const f = ok(await sb.from("protocol_phases").select("id").eq("protocol_id", l.protocol), "fazy")
    if (f.length) ok(await sb.from("protocol_phase_content").delete().in("phase_id", f.map((x) => x.id)), "treści")
    ok(await sb.from("protocol_supplements").delete().eq("protocol_id", l.protocol), "suple")
    ok(await sb.from("protocol_phases").delete().eq("protocol_id", l.protocol), "fazy")
    ok(await sb.from("rehabilitation_protocols").delete().eq("id", l.protocol), "protokół")
  }
  if (l.templates.length) {
    if (ok(await sb.from("patient_programs").select("id").in("template_id", l.templates), "programy").length) throw new Error("Szablon ma już programy — nie usuwam")
    for (const t of ["program_template_surveys", "program_template_content", "program_template_items"]) ok(await sb.from(t).delete().in("template_id", l.templates), t)
    ok(await sb.from("program_templates").delete().in("id", l.templates), "szablony")
  }
  if (l.stary) ok(await sb.from("rehabilitation_protocols").update({ description: l.stary.description, indication: l.stary.indication }).eq("id", l.stary.id), "stary protokół")
}
if (process.argv.includes("--rollback")) {
  await usun(JSON.parse(readFileSync(LOG, "utf8")))
  renameSync(LOG, LOG.replace(".json", `.cofniete-${Date.now()}.json`))
  console.log("cofnięto"); process.exit(0)
}

const OPERATOR = "• Zalecenia operatora z karty wypisowej (obciążanie, orteza, kąt zgięcia) są zawsze ważniejsze niż ten plan"
const ALARM = `⚠️ PILNIE SKONTAKTUJ SIĘ ZE SZPITALEM LUB LEKARZEM:
• Gorączka, wyciek lub narastające zaczerwienienie rany
• Silny ból, obrzęk i ocieplenie łydki; przy duszności lub bólu w klatce dzwoń pod 112
• Kolano zablokowane: nie da się go wyprostować
• Ból, którego nie zmniejszają leki`

// [ćwiczenie, serie, powtórzenia, sekundy, notatka]
const QS = "Quad Set (izometria czworogłowego)", PROP = "Heel prop", RZEPKA = "Patella Mobilization", POMPA = "Pompowanie stopą (Ankle Pumps)"
const SLR = "Straight Leg Raise (SLR)", SLIZG = "Heel slides z calf raise", ODW = "Odwodzenie biodra w leżeniu bokiem", CLAM = "Odwodzenie w leżeniu bokiem — clamshell"
const LYDKI = "Calf Raise", CIEZAR = "Weight shifts — przenoszenie ciężaru", MINI = "Mini Squat (ostrożnie — zakres do granicy bólu)", SCIANA = "Przysiad izometryczny przy ścianie"
const STEP = "Step Up (10cm, bez bólu)", BALANS = "Single leg Balance", MOSTEK = "Mostek (Glute Bridge)", TKE = "Wyprost kolana w staniu z gumą", BOK = "Chód bokiem z gumą"
const PRZEDNI = "Przysiad przedni", WYKROK = "Wykrok z gumą na kolanie", DOWN = "Step Down (eccentric)", MC1 = "Martwy ciąg jednonóż", LYDKA1 = "Wspięcie na palce — jednonóż (Single-Leg Calf Raise)"
const NIEST = "Balans jednonóż na niestabilnym podłożu", SKOKI = "Skoki obunóż z kontrolowanym lądowaniem", BIEG = "Stopniowy powrót do biegania"
const J1 = "Przysiad jednonóż", PROGR = "Progresja skoków", KIER = "Bieg z zmianami kierunku", PILKA = "Balans jednonóż z łapaniem piłki", ZEGAR = "Wykroki dookoła zegara"

const P = {
  indication: "Stan po artroskopowym szyciu łąkotki (rozdarcie podłużne, uszkodzenie typu ramp, niestabilna łąkotka boczna). Rozdarcie promieniste: 6 tygodni bez obciążania, patrz opis. NIE stosować po szyciu korzenia łąkotki ani po przeszczepie bez planu od operatora. Po częściowym usunięciu łąkotki wybierz protokół „Łąkotka (Leczenie Zachowawcze / Post-op Meniscektomia)”.",
  description: `Zszyta łąkotka potrzebuje czasu, żeby się zrosnąć, dlatego przez pierwsze tygodnie ograniczamy zgięcie i obciążanie, a do 12. tygodnia unikamy głębokich przysiadów. Podstawa: Mass General Brigham (2021), Hospital for Special Surgery (2021–2023) i RJAH NHS (2020). Terminy są orientacyjne, o przejściu decydują kryteria.

OBCIĄŻANIE I ZGIĘCIE WG RODZAJU ROZDARCIA (HSS):
• Podłużne, ramp, niestabilna łąkotka boczna: zgięcie 0–90° i częściowe obciążanie przez 4 tygodnie
• Promieniste i korzeń: zgięcie 0–90° i bez obciążania przez 6 tygodni

Ośrodki różnią się między sobą: Mass General utrzymuje częściowe obciążanie i zgięcie do 90° przez 6 tygodni, RJAH nie ogranicza ruchu biernego. Decyduje operator. Przy jednoczesnej rekonstrukcji ACL prowadź pacjenta protokołem ACL z ograniczeniami z tego planu.`,
  fazy: [
    { n: "Faza 1 — Ochrona szwu (tyg. 0–3)", w: 3, s: 7,
      goals: "Ochrona zszytej łąkotki\nPełny wyprost kolana\nPobudzenie mięśnia czworogłowego\nZmniejszenie obrzęku",
      intro: "Łąkotka jest zszyta, ale jeszcze niezrośnięta. Teraz najważniejsze są trzy rzeczy: pełny wyprost kolana, pobudzenie uda i spokojne gojenie. Ćwiczenia wyglądają na łatwe i takie mają być.",
      rules: `${OPERATOR}
• Chodzisz o kulach, w ortezie zablokowanej w wyproście, z obciążeniem takim, jak zalecił operator
• Schody: w górę zaczyna zdrowa noga, w dół operowana razem z kulami
• Zimny okład 15 min przez ściereczkę, noga wyżej

🚫 BEZWZGLĘDNIE NIE
• Nie zginaj kolana powyżej 90°
• Nie zginaj kolana siłą własnych mięśni i nie wciskaj pięty w podłoże, bo mięśnie z tyłu uda ciągną za łąkotkę
• Nie podkładaj poduszki pod kolano, tylko pod piętę
• Nie skręcaj ciała na operowanej nodze i nie kucaj

${ALARM}

KRYTERIA PRZEJŚCIA DO FAZY 2:
• Pełny wyprost kolana (0°)
• Zgięcie z pomocą do 90°
• Uniesienie prostej nogi bez uginania kolana
• Obrzęk i ból pod kontrolą`,
      ex: [
        [QS, 3, 10, 5, "3× dziennie. Rzepka ma wyraźnie przesunąć się w górę."],
        [PROP, 3, null, 300, "Wałek tylko pod piętą. Jeśli szyty był przedni róg łąkotki, najpierw zapytaj operatora."],
        [RZEPKA, 2, null, 60, "Udo rozluźnione, ruch we wszystkich kierunkach."],
        [SLIZG, 2, 10, null, "Tylko do 90°. Przełóż ręcznik pod stopą i przyciągaj nogę rękami, tył uda ma być luźny."],
        [SLR, 3, 10, null, "Tylko gdy kolano pozostaje całkiem proste. Jeśli się ugina, rób w ortezie albo wróć do napinania uda."],
        [ODW, 3, 10, null, "Kolano proste, w razie potrzeby w ortezie."],
        [POMPA, 3, 20, null, "Kilka razy dziennie, pomaga na obrzęk i krążenie."],
      ] },
    { n: "Faza 2 — Powrót do obciążania (tyg. 4–6)", w: 3, s: 7,
      goals: "Stopniowe obciążanie nogi\nUtrzymanie pełnego wyprostu\nAktywacja bioder i łydek",
      intro: "Kolano jest spokojniejsze, a Ty stopniowo wracasz do obciążania nogi. Tempo wyznacza operator, bo szew nadal się goi, nawet jeśli nic już nie boli.",
      rules: `${OPERATOR}
• Orteza i kule zostają, dopóki operator nie pozwoli ich odstawić
• Zgięcie nadal do 90°, chyba że operator pozwolił na więcej
• Rozdarcie promieniste: do końca 6. tygodnia bez obciążania, więc pomiń ćwiczenia w staniu
• Ból podczas ćwiczenia maks. 3/10, obrzęk nie narasta następnego dnia

🚫 NADAL NIE
• Bez przysiadów, kucania i klękania
• Bez skrętów na operowanej nodze
• Bez ćwiczeń z oporem na tył uda

KRYTERIA PRZEJŚCIA DO FAZY 3:
• Minęło 6 tygodni i operator pozwolił na pełne obciążanie
• Uniesienie prostej nogi bez uginania kolana i bez ortezy
• Pełny wyprost, jak w drugiej nodze
• Brak narastającego obrzęku
• Ból ≤ 3/10`,
      ex: [
        [QS, 3, 10, 5, null],
        [SLR, 3, 12, null, "Kolano całkiem proste przez cały ruch."],
        [SLIZG, 3, 10, null, "Nadal do 90° i z pomocą ręcznika."],
        [CLAM, 3, 12, null, "Bez gumy, kolana ugięte najwyżej do 90°."],
        [ODW, 3, 12, null, null],
        [CIEZAR, 2, 10, null, "Przy blacie. Tylko tyle ciężaru, ile pozwolił operator. Po rozdarciu promienistym pomiń."],
        [LYDKI, 3, 10, null, "Przy blacie, większość ciężaru na zdrowej nodze. Po rozdarciu promienistym pomiń."],
      ] },
    { n: "Faza 3 — Chód i podstawowa siła (tyg. 7–12)", w: 6, s: 4,
      goals: "Chód bez kul i utykania\nPełny zakres ruchu\nSiła uda i bioder w bezpiecznym zakresie",
      intro: "Odkładasz kule i ortezę, gdy udo pewnie trzyma kolano. Zaczynamy budować siłę, ale w płytkim zakresie, bo głębokie zgięcie pod obciążeniem najmocniej naciska na zszyte miejsce.",
      rules: `${OPERATOR}
• Przysiady do ok. 60° zgięcia, do 12. tygodnia nigdy głębiej niż 90°
• Kolano zawsze nad środkiem stopy
• Rower stacjonarny bez oporu, gdy zgięcie przekracza 110°
• Obrzęk następnego dnia oznacza, że było za dużo: zmniejsz liczbę serii

🚫 Unikaj
• Głębokich przysiadów, kucania i klęczenia na piętach
• Biegania, skoków i skrętów na jednej nodze
• Pływania żabką
• Ciężkich ćwiczeń na sam tył uda

KRYTERIA PRZEJŚCIA DO FAZY 4:
• Chód bez utykania
• Pełny czynny zakres ruchu, jak w drugiej nodze
• Równy przysiad bez przenoszenia ciężaru na zdrową nogę
• Wejście i zejście ze stopnia 20 cm z dobrą kontrolą
• Siła czworogłowego co najmniej 70% drugiej nogi (pomiar w gabinecie)`,
      ex: [
        [MINI, 3, 12, null, "Do ok. 60° zgięcia, ciężar równo na obu nogach."],
        [SCIANA, 3, null, 20, "Nie schodź niżej niż do 60° zgięcia."],
        [TKE, 3, 15, null, null],
        [STEP, 3, 10, null, "Kolano nad środkiem stopy, bez odbijania się drugą nogą."],
        [MOSTEK, 3, 12, null, "Obie nogi, spokojne tempo. Zacznij, gdy tył uda nie ciągnie."],
        [BOK, 3, 10, null, "Lekka guma, płytkie ugięcie kolan."],
        [LYDKI, 3, 15, null, null],
        [BALANS, 3, null, 30, "Najpierw przy blacie, potem bez podparcia."],
      ] },
    { n: "Faza 4 — Siła i początek biegania (tyg. 13–20)", w: 8, s: 3,
      goals: "Siła jednej nogi\nKontrola lądowania\nStopniowy powrót do biegania",
      intro: "Łąkotka jest już na tyle wygojona, że możemy mocniej obciążać nogę. Bieganie i skoki dochodzą dopiero wtedy, gdy siła uda jest wystarczająca, a nie dlatego, że minął odpowiedni tydzień.",
      rules: `• 3× w tygodniu, dzień przerwy między treningami
• Głębokość przysiadu zwiększaj stopniowo, tylko bez bólu i obrzęku
• Bieg i skoki dopiero po teście w gabinecie: siła czworogłowego co najmniej 80% drugiej nogi
• Bieg po prostej, co drugi dzień, na miękkim podłożu

🚫 Unikaj
• Nagłych zmian kierunku i skrętów na jednej nodze
• Głębokiego kucania z obciążeniem i rotacją

KRYTERIA PRZEJŚCIA DO FAZY 5:
• 10 przysiadów jednonóż do 60° z dobrą kontrolą kolana
• Siła nogi co najmniej 85% drugiej strony (pomiar w gabinecie)
• Trucht i skoki obunóż bez obrzęku następnego dnia
• Brak uczucia „uciekania” i przeskakiwania kolana`,
      ex: [
        [PRZEDNI, 3, 10, null, "Zacznij do 90°, potem głębiej, jeśli kolano jest spokojne."],
        [WYKROK, 3, 10, null, null],
        [DOWN, 3, 10, null, "Zacznij od stopnia 10 cm, potem 20 cm."],
        [MC1, 3, 10, null, null],
        [LYDKA1, 3, 12, null, null],
        [NIEST, 3, null, 30, null],
        [SKOKI, 3, 8, null, "Dopiero po teście siły. Ciche lądowanie, ciężar równo na obu nogach."],
        [BIEG, 1, null, 1200, "Dopiero po teście siły, osobno od dnia siłowego. Zaczynaj od 4 min marszu i 1 min truchtu."],
      ] },
    { n: "Faza 5 — Powrót do sportu i utrzymanie", w: 16, s: 2,
      goals: "Bezpieczny powrót do sportu\nZmiany kierunku i lądowanie na jednej nodze\nUtrzymanie siły",
      intro: "Ostatni etap: kolano uczy się szybkich i nieprzewidywalnych ruchów. Do pełnego sportu wracasz najwcześniej po 6 miesiącach od operacji i po testach, nie tylko dlatego, że nic nie boli.",
      rules: `ZASADY fazy 5:
• 2 sesje w tygodniu, plus trening Twojej dyscypliny
• Najpierw zaplanowane zmiany kierunku, potem na sygnał
• Skoki: z dwóch nóg na jedną, na końcu jednonóż
• Trening bez kontaktu, potem pełny trening, na końcu mecz

KRYTERIA powrotu do sportu:
• Min. 6 miesięcy po operacji i zgoda operatora
• Siła i testy skoków co najmniej 90% drugiej nogi
• Brak bólu, obrzęku i wahania przy ruchach z Twojej dyscypliny

KIEDY WRÓCIĆ DO FAZY 4 / NAPISAĆ DO FIZJOTERAPEUTY:
• Ból > 3/10 lub obrzęk utrzymuje się dłużej niż tydzień
• Przeskakiwanie, blokowanie lub „uciekanie” kolana`,
      ex: [
        [J1, 3, 8, null, "Do 60°, kolano nad środkiem stopy."],
        [MC1, 3, 10, null, "Dołóż ciężar."],
        [ZEGAR, 3, 8, null, null],
        [PROGR, 3, 6, null, "Z dwóch nóg na jedną, potem jednonóż."],
        [KIER, 4, 6, null, "Najpierw łagodne łuki, potem ostrzejsze zwroty."],
        [PILKA, 3, 10, null, null],
      ] },
  ],
}

// --- kontrola ---
const nazwy = [...new Set(P.fazy.flatMap((f) => f.ex.map((e) => e[0])))]
const E = new Map()
for (const e of ok(await sb.from("exercises").select("id,name,animated_gif_url,video_url,thumbnail_url").in("name", nazwy), "ćwiczenia")) { if (E.has(e.name)) throw new Error("Dubel nazwy: " + e.name); E.set(e.name, e) }
const brak = nazwy.filter((n) => !E.has(n)); if (brak.length) throw new Error("Brak w bazie: " + brak.join(", "))
const moje = (n) => /fizjofy|exercise-media\/(loops|posters)/.test(`${E.get(n).animated_gif_url} ${E.get(n).video_url} ${E.get(n).thumbnail_url}`)
const total = P.fazy.reduce((a, f) => a + f.w, 0)
console.log(NAZWA, `(${total} tyg.)`)
for (const f of P.fazy) {
  if (new Set(f.ex.map((e) => e[0])).size !== f.ex.length) throw new Error("Dubel w fazie: " + f.n)
  console.log(`  ${f.n} — ${f.ex.length} ćw., Twoje: ${f.ex.filter((e) => moje(e[0])).length}`)
}
console.log("Nie Twoje:", nazwy.filter((n) => !moje(n)).join(" · "))
const S = new Map(ok(await sb.from("supplements").select("id,name").in("name", ["BICAPS collagen", "BICAPS C 1000", "BICAPS D3 2000", "BICAPS mag B6"]), "suple").map((s) => [s.name, s.id]))
if (S.size !== 4) throw new Error("Brak suplementu")
const [koos] = ok(await sb.from("surveys").select("id").ilike("name", "KOOS%"), "KOOS")
const stary = ok(await sb.from("rehabilitation_protocols").select("id,description,indication").eq("name", STARY).single(), "stary protokół")
if (ok(await sb.from("rehabilitation_protocols").select("id").eq("name", NAZWA), "istniejący").length) throw new Error("Protokół już istnieje")
if (!process.argv.includes("--apply")) { console.log("\nPróba OK. Zapis: --apply"); process.exit(0) }
if (existsSync(LOG)) throw new Error("Istnieje log — najpierw --rollback")

const log = { protocol: null, templates: [], stary: null }
try {
  log.protocol = ok(await sb.from("rehabilitation_protocols").insert({ practitioner_id: PRACT, name: NAZWA, description: P.description, indication: P.indication, total_weeks: total, body_part: "Kolano", is_public: false }).select("id").single(), NAZWA).id
  for (const [i, f] of P.fazy.entries()) {
    const t = ok(await sb.from("program_templates").insert({ practitioner_id: PRACT, name: `Szycie łąkotki — F${i + 1}: ${f.n.replace(/^Faza \d+ — /, "")}`, body_part: "Kolano", duration_weeks: f.w, sessions_per_week: f.s, is_public: false }).select("id").single(), f.n)
    log.templates.push(t.id)
    ok(await sb.from("program_template_items").insert(f.ex.map(([n, sets, reps, sec, notes], k) => ({ template_id: t.id, exercise_id: E.get(n).id, order: k + 1, sets, reps, duration_seconds: sec, rest_seconds: 60, notes }))), "pozycje")
    const ph = ok(await sb.from("protocol_phases").insert({ protocol_id: log.protocol, order: i + 1, name: f.n, goals: f.goals, duration_weeks: f.w, template_id: t.id, patient_intro: f.intro, rules: f.rules }).select("id").single(), "faza")
    if (i === 0 || i === P.fazy.length - 1) {
      ok(await sb.from("protocol_phase_content").insert({ phase_id: ph.id, content_id: null, survey_id: koos.id, order: 0 }), "KOOS faza")
      ok(await sb.from("program_template_surveys").insert({ template_id: t.id, survey_id: koos.id, schedule: "on_start", order: 1 }), "KOOS szablon")
    }
  }
  ok(await sb.from("protocol_supplements").insert([
    ["BICAPS collagen", "Wsparcie regeneracji: kolagen buduje łąkotkę, ścięgna i więzadła"],
    ["BICAPS C 1000", "Witamina C bierze udział w tworzeniu kolagenu, potrzebnego do gojenia"],
    ["BICAPS D3 2000", "Wsparcie mięśni i kości w czasie mniejszej aktywności"],
    ["BICAPS mag B6", "Wsparcie pracy mięśni w czasie odbudowy siły uda"],
  ].map(([n, notes]) => ({ protocol_id: log.protocol, supplement_id: S.get(n), notes }))), "suple")
  log.stary = stary
  ok(await sb.from("rehabilitation_protocols").update({
    description: stary.description.replace("po szyciu łąkotki stosuj osobny protokół pooperacyjny ustalony z chirurgiem", `po szyciu łąkotki wybierz protokół „${NAZWA}”`),
    indication: stary.indication.replace("Po szyciu łąkotki — inny protokół", `Po szyciu łąkotki — protokół „${NAZWA}”`),
  }).eq("id", stary.id), "stary protokół")
} catch (e) { await usun(log); throw e }
writeFileSync(LOG, JSON.stringify({ created_at: new Date().toISOString(), ...log }, null, 1))
console.log(`\n✓ protokół + ${log.templates.length} szablonów. Id: ${LOG}`)
