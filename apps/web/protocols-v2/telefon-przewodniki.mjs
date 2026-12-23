// Przewodniki do 15 programów bez osobnego poradnika, w układzie na telefon. Szablon z edukacja/telefon.mjs.
// Treść: guides.mjs + fazy z bazy; opisy faz poniżej (FAZY) to teksty z bazy, skrócone i wygładzone dla pacjenta.
// Pozostałe 29 programów ma przewodnik połączony z poradnikiem: edukacja/telefon-<slug>.mjs, pole `program`.
// Uruchom z apps/web:  node protocols-v2/telefon-przewodniki.mjs programy.json [fragment nazwy ...]
// programy.json: rehabilitation_protocols?select=name,protocol_phases(name,order,duration_weeks,patient_intro,program_templates(sessions_per_week))
// Wynik: ../../PDF/edukacja-telefon/<slug>.pdf
import { readFileSync } from "node:fs"
import { fileURLToPath } from "node:url"
import { zbuduj } from "../edukacja/telefon.mjs"
import { slugify, weeks, cleanPhase, frequencyFor, promLabel } from "./build-guides.mjs"
import { GUIDES, REGION } from "./guides.mjs"

const FAZY = {
  "Discektomia Lędźwiowa": [
    ["Ucisk na nerw ustępuje stopniowo w ciągu kilku tygodni.", "Mrowienie i pieczenie w nodze zmniejsza się zwykle przez 3–6 miesięcy.", "Najważniejszy jest chód. Zacznij od 5 minut i wydłużaj go każdego dnia."],
    ["Rana się goi, a nerw się regeneruje.", "Teraz budzimy głębokie mięśnie, które przez ból i operację pracowały słabiej.", "Nie forsuj, gdy ból nerwowy w nodze się nasila."],
  ],
  "Endoproteza Biodra": [
    ["Wstaniesz i zaczniesz chodzić w ciągu 24–48 godzin. To nie za wcześnie: ruch zmniejsza ryzyko zakrzepicy i przyspiesza powrót do sprawności.", "Ból po operacji jest normalny. Do 4 na 10 podczas ćwiczeń jest w porządku."],
    ["Jesteś w domu, ale zasady ochrony biodra nadal obowiązują.", "**Nie siadaj** na niskich kanapach. **Nie krzyżuj** nóg. **Nie pochylaj się** do przodu powyżej 90°.", "Ćwicz powoli i z kontrolą. Ból do 4 na 10 jest w porządku."],
  ],
  "Łokieć Tenisisty": [
    ["Ból z boku łokcia przy chwytaniu bierze się z przeciążenia ścięgna.", "Pierwsze ćwiczenia wyglądają prosto: napinasz mięśnie bez ruchu. To dobry początek, bo ścięgno pracuje, ale się nie przeciąża."],
    ["Czas obciążyć ścięgno przez ruch. Najważniejsze jest powolne opuszczanie nadgarstka z ciężarem.", "Nie spiesz się z dokładaniem ciężaru. Lepiej dłużej zostać przy małym niż wrócić do punktu wyjścia."],
  ],
  "Koślawe Kolana — Dziecko": [
    ["Dziecko nie rozumie „koślawości kolan”, ale rozumie zabawę. Dlatego ćwiczenia są grą.", "Uczymy dziecko czuć dobre ustawienie kolan i budzimy słabsze mięśnie.", "Ćwiczcie razem. Wystarczy 15 minut."],
    ["Dziecko czuje już dobre ustawienie kolan.", "Teraz dochodzą trudniejsze zabawy na stojąco i na równowagę."],
    ["Największa praca za Wami. Krótki zestaw 3 razy w tygodniu utrzymuje to, co udało się wypracować."],
  ],
  "Niestabilność Barku": [
    ["Bark wyszedł ze stawu, a tkanki, które go trzymają, zostały naciągnięte lub uszkodzone. Potrzebują czasu.", "Chronimy bark przed kolejnym zwichnięciem i jednocześnie utrzymujemy siłę mięśni. Im są silniejsze, tym bezpieczniejszy bark."],
    ["Tkanki się goją. Teraz mięśnie uczą się trzymać bark w ruchu.", "Nadal unikamy ryzykownej pozycji: ręka w górze i na zewnątrz. Do pełnego zakresu wracamy stopniowo."],
  ],
  "Shin Splints": [
    ["Ból piszczeli pojawia się zwykle, gdy treningu przybywa zbyt szybko, a kość i mięśnie nie nadążają.", "Teraz dajemy im czas. Formę utrzymasz na rowerze, w basenie albo biegając w wodzie."],
    ["Piszczel się uspokaja. Wzmacniamy mięśnie, które ją chronią.", "Łydka amortyzuje wstrząsy przy biegu, a pośladki i mięsień z przodu goleni pilnują ustawienia całej nogi."],
  ],
  "Tendinopatia Rzepki": [
    ["Ból pod rzepką przy skokach i lądowaniach to sygnał przeciążonego ścięgna.", "Sam odpoczynek go nie wyleczy. Zaczynamy od napinania mięśni bez ruchu, które może zmniejszyć ból i zaczyna wzmacniać ścięgno."],
    ["Główne ćwiczenie to przysiad na jednej nodze na desce pochylonej o 25°.", "Opuszczaj się powoli, przez 3–4 sekundy. Wracaj w górę z pomocą zdrowej nogi lub rąk.", "Ból do 4 na 10 podczas ćwiczenia jest w porządku."],
  ],
  "Tendinopatia de Quervain": [
    ["Dwa ścięgna kciuka biegną przez wąski kanał przy nadgarstku i zostały podrażnione. Boli przy odwodzeniu i zginaniu kciuka, np. gdy podnosisz dziecko.", "Teraz zmniejszamy obciążenie i delikatnie ruszamy kciukiem. Pomaga szyna, która go unieruchamia."],
    ["Powolne ćwiczenia z gumą wzmacniają ścięgna i zwiększają ich odporność.", "Umiarkowany ból, 3–4 na 10, jest w porządku. Nie ćwicz do ostrego bólu."],
  ],
}

const OUT = fileURLToPath(new URL("../../../PDF/edukacja-telefon/", import.meta.url))
const kreska = (s) => s.replace(/ — /g, " – ")
const duza = (s) => s.replace(/^„?./, (x) => x.toUpperCase())
const ileRazy = (n) => (n && n < 7 ? `${n} ${n === 1 ? "raz" : "razy"} w tygodniu` : "codziennie")
/** Długi opis dzieli na akapity po najwyżej dwa zdania. */
const akapity = (s) => (kreska(s).match(/.+?[.!?](?=\s+[A-ZĄĆĘŁŃÓŚŹŻ„]|$)|.+$/gs) ?? []).reduce((a, z, i) => (i % 2 ? (a[a.length - 1] += " " + z.trim()) : a.push(z.trim()), a), [])

export function przewodnik(p) {
  const g = GUIDES.find((x) => p.name.includes(x.match))
  const wlasne = Object.entries(FAZY).find(([k]) => p.name.includes(k))?.[1] ?? []
  const fazy = p.protocol_phases.sort((a, b) => a.order - b.order).map((f, i) => {
    const s = f.program_templates?.sessions_per_week
    const ile = ileRazy(s === undefined ? frequencyFor(p.name, i + 1) : s)
    const utrzymanie = !g.limits && cleanPhase(f.name) === "Utrzymanie" && [`Najtrudniejsze za Tobą. Teraz krótki zestaw ćwiczeń ${ile}, ok. 15–20 minut, utrzymuje to, co udało się odbudować.`, "Nie odpuszczaj, gdy nic już nie boli. Regularność pomaga uniknąć nawrotu."]
    return { nazwa: cleanPhase(f.name), tyg: f.duration_weeks, ile, opis: wlasne[i] ?? (utrzymanie || akapity(f.patient_intro)) }
  })
  const testy = [promLabel(g.prom), promLabel(g.extraProm)].filter(Boolean).map(kreska)
  const potrzebne = g.needs ?? ["guma oporowa i miniband w 2–3 oporach", "krzesło bez podłokietników", "kawałek ściany i podłogi", "niski stopień", "ręcznik i plecak do zwiększania obciążenia"]
  const alarm = [{ alarm: "Skontaktuj się pilnie, jeśli wystąpi", objawy: (g.redFlags ?? REGION[g.region].redFlags).map((x) => duza(kreska(x))) }, { uwaga: "Duszność, ból w klatce, nagłe osłabienie albo utrata czucia? Nie czekaj na odpowiedź w aplikacji, dzwoń pod **112**." }]
  // Po dwa okresy na stronę.
  const okresy = (g.limits ?? []).map(([kiedy, tak, nie]) => ({ sytuacja: kiedy.replace(/^Tyg\. /, "Tygodnie ").replace(/tyg\.$/, "tygodnia"), rady: [`**Możesz:** ${tak}`, `**Jeszcze unikaj:** ${nie}`] }))
  const tabela = Array.from({ length: Math.ceil(okresy.length / 2) }, (_, i) => okresy.slice(i * 2, i * 2 + 2))
  const poCzym = g.uraz ? "urazie" : "operacji"
  return {
    slug: slugify(p.name),
    tytul: kreska(p.name),
    wstep: `Twój program ćwiczeń: ${fazy.length} ${fazy.length < 5 ? "etapy" : "etapów"}, ok. ${weeks(fazy.reduce((a, f) => a + f.tyg, 0))}.`,
    strony: [
      [{ h: "Co się dzieje?" }, ...akapity(g.about).map((x) => ({ p: x }))],
      [{ h: "Warto wiedzieć" }, { lista: g.facts.map(kreska) }],
      ...(g.limits ? [alarm] : []),
      [{ h: "Twój program krok po kroku" }, { tytul: "Ile tygodni trwa każdy etap", os: fazy.map((f) => [f.nazwa, f.tyg, `${duza(f.ile)}.`]) }],
      ...fazy.map((f, i) => [{ h: `Etap ${i + 1}: ${f.nazwa}` }, { wniosek: `${weeks(f.tyg)}, ${f.ile}` }, ...f.opis.map((x) => ({ p: x }))]),
      ...tabela.map((r, i) => [{ h: i ? "Co wolno później" : "Co wolno, a czego jeszcze nie" }, ...(i ? [] : [{ uwaga: g.uraz ? "Czas liczymy od urazu lub operacji." : "Czas liczymy od operacji." }]), ...r, ...(i === tabela.length - 1 && g.limitsNote ? [{ wniosek: kreska(g.limitsNote) }] : [])]),
      [{ h: "Ile bólu jest w porządku?" }, { bol: g.pain ? g.pain.map(([a, d]) => [duza(kreska(a)).replace(" / 10", " na 10").replace(/ · (.)/, (_, c) => `: ${c}`), d]) : true }],
      [{ h: "Układ nerwowy i ćwiczenia" }, { neuro: g.limits ? [`Po ${poCzym} układ nerwowy włącza ochronę: napina jedne mięśnie i wyłącza inne. Na początku jest potrzebna, bo daje tkankom czas na gojenie.`, "Później bywa, że trzyma dłużej, niż trzeba. Wtedy na wizytach wyciszam ją metodą **P-DTR**, a ćwiczenia utrwalają prawidłowy ruch.", "Dlatego regularność jest ważniejsza niż intensywność."] : ["Ból to nie tylko stan tkanek. To także decyzja układu nerwowego, który włącza ochronę: napina jedne mięśnie i wyłącza inne.", "Bywa, że trzyma ją dłużej, niż trzeba. Na wizytach szukam takich miejsc metodą **P-DTR** i wyciszam niepotrzebną ochronę.", "Ćwiczenia utrwalają zmianę. Dlatego regularność jest ważniejsza niż intensywność."] }],
      [{ h: "Zanim zaczniesz program" }, { p: "**Przygotuj:**" }, { lista: potrzebne.map(kreska) }, { kroki: [[testy.length ? "Wypełnij ankiety w aplikacji" : "Wypełnij ankietę w aplikacji", testy.length ? `Krótką ankietę wstępną i kwestionariusz ${testy.join(" oraz ")}. Po programie porównamy wyniki.` : "Czeka tam krótka ankieta wstępna."], ["Po każdej sesji zaznacz ból i trudność", "Na tej podstawie decyduję, kiedy zmienić etap. Nowy zestaw ćwiczeń pojawi się w aplikacji sam."]] }],
      ...(g.limits ? [] : [alarm]),
      [{ uwaga: "Pytania? Napisz do mnie na czacie w aplikacji." }, { stopka: true }],
    ],
  }
}

/** Programy bez połączonego poradnika. */
export const BEZ_PARY = ["Discektomia Lędźwiowa", "Endoproteza Biodra", "Łokieć Tenisisty", "Koślawe Kolana — Dziecko", "Niestabilność Barku", "Odbarczenie Podbarkowe", "Stabilizacja (Bankart)", "Szycie Stożka Rotatorów", "Szycie Łąkotki", "Shin Splints", "Tendinopatia Rzepki", "Tendinopatia de Quervain", "Zerwanie Ścięgna Achillesa", "Złamanie Kostki", "Złamanie Nadgarstka"]

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [plik, ...nazwy] = process.argv.slice(2)
  const programy = JSON.parse(readFileSync(plik, "utf8")).filter((p) => BEZ_PARY.some((n) => p.name.includes(n)) && (!nazwy.length || nazwy.some((n) => p.name.includes(n))))
  await Promise.all(programy.map((p) => zbuduj(przewodnik(p), OUT)))
}
