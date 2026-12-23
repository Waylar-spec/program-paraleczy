// Przewodniki do programów („Przewodnik — …”) w układzie na telefon. Treść ta sama co w build-guides.mjs, szablon z edukacja/telefon.mjs.
// Uruchom z apps/web:  node protocols-v2/telefon-przewodniki.mjs programy.json "fragment nazwy" [...]
// programy.json: rehabilitation_protocols?select=name,protocol_phases(name,order,duration_weeks,patient_intro,program_templates(sessions_per_week))
// Wynik: ../../PDF/przewodniki-telefon/<slug>.pdf. Bez programów po operacji (tabela „limits”), te czekają na swój układ.
import { readFileSync } from "node:fs"
import { fileURLToPath } from "node:url"
import { zbuduj } from "../edukacja/telefon.mjs"
import { slugify, weeks, freqLabel, cleanPhase, frequencyFor, promLabel } from "./build-guides.mjs"
import { GUIDES, REGION } from "./guides.mjs"

const OUT = fileURLToPath(new URL("../../../PDF/przewodniki-telefon/", import.meta.url))
const kreska = (s) => s.replace(/ — /g, " – ")
const duza = (s) => s[0].toUpperCase() + s.slice(1)
/** Długi opis dzieli na akapity po najwyżej dwa zdania. */
const akapity = (s) => (kreska(s).match(/.+?[.!?](?=\s+[A-ZĄĆĘŁŃÓŚŹŻ„]|$)|.+$/gs) ?? []).reduce((a, z, i) => (i % 2 ? (a[a.length - 1] += " " + z.trim()) : a.push(z.trim()), a), []).map((p) => ({ p }))

function przewodnik(p) {
  const g = GUIDES.find((x) => p.name.includes(x.match))
  if (!g) throw new Error("brak przewodnika: " + p.name)
  if (g.limits) throw new Error("program po operacji, brak układu: " + p.name)
  const fazy = p.protocol_phases.sort((a, b) => a.order - b.order).map((f, i) => {
    const s = f.program_templates?.sessions_per_week
    return { nazwa: cleanPhase(f.name), tyg: f.duration_weeks, ile: freqLabel(s === undefined ? frequencyFor(p.name, i + 1) : s), opis: f.patient_intro }
  })
  const testy = [promLabel(g.prom), promLabel(g.extraProm)].filter(Boolean).map(kreska)
  const potrzebne = g.needs ?? ["guma oporowa (taśma) i miniband, w 2–3 oporach", "krzesło bez podłokietników, ściana, kawałek podłogi", "stopień lub najniższy schodek", "ręcznik i plecak (do zwiększania obciążenia)"]
  return {
    slug: slugify(p.name),
    tytul: p.name,
    wstep: `Twój program ćwiczeń domowych: ${fazy.length} ${fazy.length < 5 ? "fazy" : "faz"}, ok. ${weeks(fazy.reduce((a, f) => a + f.tyg, 0))}.`,
    strony: [
      [{ h: "Co się dzieje?" }, ...akapity(g.about)],
      [{ h: "Warto wiedzieć" }, { lista: g.facts.map(kreska) }],
      [{ h: "Jak przebiega program" }, { tytul: "Ile tygodni trwa każda faza", os: fazy.map((f, i) => [`Faza ${i + 1}: ${f.nazwa}`, f.tyg, duza(f.ile)]) }, { uwaga: "Fazę zmieniam na podstawie Twoich postępów, bólu i regularności, a nie tylko kalendarza. Nowy zestaw ćwiczeń pojawi się w aplikacji sam." }],
      ...fazy.map((f, i) => [{ h: `Faza ${i + 1}: ${f.nazwa}` }, { wniosek: `${duza(weeks(f.tyg))}, ${f.ile}` }, ...akapity(f.opis ?? "")]),
      [{ h: "Ile bólu jest w porządku?" }, { bol: true }],
      [{ h: "Dlaczego układ nerwowy i ćwiczenia" }, { neuro: ["Ból i ograniczony ruch to nie tylko stan tkanek. To także decyzja układu nerwowego, który włącza ochronę: napina jedne mięśnie i wyłącza inne.", "Bywa, że trzyma ją dłużej, niż trzeba, np. przez stary uraz, bliznę albo przeciążenie w innym miejscu.", "Na wizytach pracuję metodą P-DTR: szukam tych źródeł i wyłączam niepotrzebną ochronę. Ćwiczenia utrwalają zmianę.", "Dlatego regularność jest ważniejsza niż intensywność."] }],
      [{ h: "Czego potrzebujesz" }, { lista: potrzebne.map((x) => duza(kreska(x))) }, { h: "Zanim zaczniesz" }, { kroki: [["Wypełnij ankietę w aplikacji", `Czeka tam krótka ankieta wstępna${testy.length ? ` i kwestionariusz ${testy.join(" oraz ")}` : ""}. Po programie porównamy wyniki.`], ["Po każdej sesji zaznacz ból i trudność", "To dla mnie najważniejsza informacja przy zmianie fazy."]] }],
      [{ alarm: "Skontaktuj się pilnie, jeśli wystąpi", objawy: (g.redFlags ?? REGION[g.region].redFlags).map((x) => duza(kreska(x))) }, { stopka: true }],
    ],
  }
}

const [plik, ...nazwy] = process.argv.slice(2)
for (const p of JSON.parse(readFileSync(plik, "utf8"))) if (nazwy.some((n) => p.name.includes(n))) await zbuduj(przewodnik(p), OUT)
