// Porządek w ćwiczeniach oddechowych, aktywnościach i poradach:
// - oddechówki: polskie nazwy, opisy z bezpieczeństwem, odtwarzacz z logo, miniatury,
// - marsz / rower / basen / bieganie: jeden typ z timerem, czas domyślny zamiast „3 × 12”,
// - porady (PEACE & LOVE): bez starych kroków PRICE i bez starych notatek w programach.
// node --env-file=.env.local oddech-aktywnosci.mjs [--apply | --rollback]
import { createClient } from "@supabase/supabase-js"
import { existsSync, readFileSync, writeFileSync, readdirSync } from "node:fs"
import path from "node:path"

const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY)
const APPLY = process.argv.includes("--apply"), ROLLBACK = process.argv.includes("--rollback")
const BACKUP = "../../docs/audyt/oddech-aktywnosci-kopia.json"
const ok = ({ data, error }, co) => { if (error) throw new Error(`${co}: ${error.message}`); return data }

if (ROLLBACK) {
  for (const r of JSON.parse(readFileSync(BACKUP, "utf8"))) ok(await sb.from(r.t).update(r.przed).eq("id", r.id), r.id)
  console.log("✓ cofnięto"); process.exit(0)
}

const STOP = "Przerwij i oddychaj normalnie, jeśli poczujesz zawroty głowy, duszność lub mrowienie."
const HOLD = "Uwaga: przy ciąży, chorobie serca, nieuregulowanym ciśnieniu lub padaczce nie wstrzymuj oddechu bez zgody lekarza."
const aktywnosc = (min, color = "sky") => ({ exercise_type: "aerobic_session", running_config: { color, totalMinutes: min }, default_sets: 1, default_reps: null, default_duration_seconds: min * 60 })

// klucz = obecna nazwa; `ikona` = narysuj miniaturę
const ZMIANY = {
  "Koherencja HRV": {
    name: "Oddech koherencyjny (koherencja serca)", name_en: "HRV Coherence Breathing",
    description: `Spokojny, równy oddech nosem: 5,5 sekundy wdechu i 5,5 sekundy wydechu, czyli 5–6 oddechów na minutę. Pomaga się wyciszyć i zwiększa zmienność rytmu zatokowego (HRV) w trakcie ćwiczenia.\n\n• Usiądź wygodnie lub połóż się, rozluźnij barki i szczękę\n• Oddychaj cicho, dolną częścią klatki i brzuchem\n• Nie nabieraj powietrza na siłę\n\n${STOP}`,
    default_sets: 1, default_duration_seconds: 300, ikona: "oddech",
  },
  "Box Breathing": {
    name: "Oddech pudełkowy 4-4-4-4", name_en: "Box Breathing",
    description: `Cztery równe części po 4 sekundy: wdech, zatrzymanie, wydech, zatrzymanie. Uspokaja i pomaga się skupić.\n\n• Usiądź prosto, stopy oprzyj o podłogę\n• Przy zatrzymaniu nie napinaj gardła ani barków\n\n${STOP}\n${HOLD}`,
    default_sets: 1, default_duration_seconds: 300, ikona: "oddech",
  },
  "4-7-8 Oddychanie": {
    name: "Oddech 4-7-8", name_en: "4-7-8 Breathing",
    description: `Wdech nosem 4 sekundy, zatrzymanie 7, długi wydech ustami 8. Cztery oddechy wystarczą. Dobry wieczorem, przed snem.\n\n• Wydychaj powoli przez lekko ściągnięte usta\n• Jeśli to za długo, oddychaj w swoim tempie, ale wydech niech będzie dłuższy niż wdech\n\n${STOP}\n${HOLD}`,
    default_sets: 1, ikona: "oddech",
  },
  "Oddech redukcyjny": {
    name: "Oddech redukcyjny (Buteyko)", name_en: "Buteyko Reduced Breathing",
    description: `Bardzo lekki, cichy oddech nosem z krótką pauzą po wydechu. Uczy oddychać spokojniej i płycej, bez nabierania powietrza na zapas.\n\n• Możesz czuć lekki niedosyt powietrza, ale nigdy duszność\n• Usta zamknięte, barki luźne\n\n${STOP}\n${HOLD}\nPrzy astmie nie odstawiaj leków i miej inhalator pod ręką.`,
    default_sets: 1, default_duration_seconds: 300, ikona: "oddech",
  },
  "Oddychanie przez nos i nucenie": {
    exercise_type: "breathing", default_sets: 1, default_duration_seconds: 120,
    breathing_config: { color: "emerald", pattern: "humming", sessionDuration: 120, phases: [{ label: "Wdech", cue: "nosem", duration: 4 }, { label: "Wydech", cue: "nuć „mmm” z zamkniętymi ustami", duration: 6 }] },
  },
  "Spacer": aktywnosc(30),
  "Spacer/Aktywność aerobowa": aktywnosc(30),
  "Water walking / pływanie (jeśli dostępne)": { ...aktywnosc(20), name: "Chodzenie w wodzie / pływanie", name_en: "Water walking / swimming", ikona: "woda", podmien: true },
  "Stationary Bike (niski opór)": { ...aktywnosc(15), name: "Rower stacjonarny (niski opór)", name_en: "Stationary Bike" },
  "Ćwiczenia aerobowe": { default_sets: 1, default_duration_seconds: 1800, ikona: "puls" },
  "Stopniowy powrót do biegania": { default_sets: 1, default_duration_seconds: 1500, minuty: 25, ikona: "stopy" }, // 5 + 5 × (1 + 2) + 5
  "Bieganie / Spacer boso po trawie": { default_duration_seconds: 600, ikona: "stopy" },
  "Chodzenie po nierównym terenie": { ikona: "stopy" },
  "Progresja skoków": { default_sets: 3, default_reps: 8, ikona: "puls-fiolet" },
  "Korekta pozycji w staniu": { ikona: "porada" },
  "PEACE & LOVE — postępowanie po skręceniu stawu skokowego": { name_en: "PEACE & LOVE — Ankle Sprain Advice", running_config: { color: "violet", totalMinutes: 0 }, ikona: "porada" },
}
const PEACE = "Zasady na pierwsze dni i dalszy powrót po skręceniu. Zaglądaj tu w razie wątpliwości. Bez długiego chłodzenia: obrzęk zmniejszaj uniesieniem nogi i opaską, a obciążaj stopniowo, gdy ból nie przekracza 3/10."

// ── Miniatury: ciemne tło, poświata, logo ──
const IKONY = {
  woda: ["#0ea5e9", '<path d="M2 6c.6.5 1.2 1 2.5 1C7 7 7 5 9.5 5c2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/><path d="M2 12c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/><path d="M2 18c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/>'],
  puls: ["#0ea5e9", '<path d="M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2"/>'],
  stopy: ["#10b981", '<path d="M4 16v-2.38C4 11.5 2.97 10.5 3 8c.03-2.72 1.49-6 4.5-6C9.37 2 10 3.8 10 5.5c0 3.11-2 5.66-2 8.68V16a2 2 0 1 1-4 0Z"/><path d="M20 20v-2.38c0-2.12 1.03-3.12 1-5.62-.03-2.72-1.49-6-4.5-6C14.63 6 14 7.8 14 9.5c0 3.11 2 5.66 2 8.68V20a2 2 0 1 0 4 0Z"/><path d="M16 17h4"/><path d="M4 13h4"/>'],
  porada: ["#8b5cf6", '<path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/>'],
}
IKONY["puls-fiolet"] = ["#8b5cf6", IKONY.puls[1]]
const HEX = { emerald: "#10b981", navy: "#2d6ae0", purple: "#8b5cf6", amber: "#d98a06" }
const pnpm = path.resolve("../../node_modules/.pnpm")
const sharp = (await import(path.join(pnpm, readdirSync(pnpm).find((d) => /^sharp@/.test(d)), "node_modules/sharp/dist/index.mjs")).catch(async () =>
  import(path.join(pnpm, readdirSync(pnpm).find((d) => /^sharp@/.test(d)), "node_modules/sharp/lib/index.js")))).default

async function miniatura(ikona, kolor) {
  const [hex, rys] = ikona === "oddech" ? [HEX[kolor], ""] : IKONY[ikona]
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="450"><defs><radialGradient id="g"><stop offset="0" stop-color="${hex}" stop-opacity=".5"/><stop offset="1" stop-color="${hex}" stop-opacity="0"/></radialGradient></defs><rect width="800" height="450" fill="#0d0f1a"/><circle cx="400" cy="225" r="300" fill="url(#g)"/><circle cx="400" cy="225" r="172" fill="none" stroke="${hex}" stroke-opacity=".45" stroke-width="2"/><circle cx="400" cy="225" r="142" fill="${hex}"/>${rys ? `<g transform="translate(316 141) scale(7)" fill="none" stroke="#fff" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${rys}</g>` : ""}</svg>`
  const logo = await sharp("public/logo-white.png").resize(ikona === "oddech" ? 210 : 54).toBuffer()
  return sharp(Buffer.from(svg)).composite([ikona === "oddech" ? { input: logo, left: 295, top: 125 } : { input: logo, left: 728, top: 378 }]).webp({ quality: 88 }).toBuffer()
}

const kopia = []
const zmien = async (t, wiersz, nowe, opis) => {
  const przed = Object.fromEntries(Object.keys(nowe).map((k) => [k, wiersz[k] ?? null]))
  if (JSON.stringify(przed) === JSON.stringify(nowe)) return
  kopia.push({ t, id: wiersz.id, przed, nowe }); console.log("•", opis, "→", Object.keys(nowe).join(", "))
}

for (const [nazwa, { ikona, minuty, podmien, ...pola }] of Object.entries(ZMIANY)) {
  const w = ok(await sb.from("exercises").select("*").eq("name", nazwa), nazwa)
  if (w.length !== 1) throw new Error(`${nazwa}: znaleziono ${w.length}`)
  const ex = w[0]
  if (minuty) pola.running_config = { ...ex.running_config, totalMinutes: minuty }
  if (ikona && (podmien || !ex.thumbnail_url)) {
    const plik = `brand/miniatura-${ex.id}.webp`
    const buf = await miniatura(ikona, ex.breathing_config?.color)
    if (APPLY) ok(await sb.storage.from("exercise-media").upload(plik, buf, { contentType: "image/webp", upsert: true }), plik)
    else writeFileSync(path.join(process.env.PODGLAD ?? "/tmp", `${ikona}-${ex.id.slice(0, 4)}.webp`), buf)
    pola.thumbnail_url = sb.storage.from("exercise-media").getPublicUrl(plik).data.publicUrl
  }
  await zmien("exercises", ex, pola, nazwa)
}

// Notatki w programach: stare PRICE → zasady zgodne z opisem (tylko szablony i aktywne programy).
const peaceId = "6588fb25-ca6e-491f-af94-2389737b8cc2"
for (const i of ok(await sb.from("program_template_items").select("*").eq("exercise_id", peaceId), "szablony")) await zmien("program_template_items", i, { notes: PEACE }, "szablon: PEACE & LOVE")
for (const i of ok(await sb.from("patient_program_items").select("*, patient_programs!inner(status)").eq("exercise_id", peaceId).eq("patient_programs.status", "active"), "programy")) await zmien("patient_program_items", i, { notes: PEACE }, "aktywny program: PEACE & LOVE")
// Bieganie bez własnej rozpiski: czas ma się zgadzać z krokami (25 min).
for (const i of ok(await sb.from("program_template_items").select("*").eq("exercise_id", "d2c11f7c-a35f-4441-b26e-4e952efec025"), "bieganie"))
  if (i.duration_seconds === 1200 && i.notes === "Od drugiej połowy fazy (gdy pozostałe ćwiczenia są łatwe).") await zmien("program_template_items", i, { duration_seconds: 1500 }, "szablon: bieganie 25 min")

console.log(kopia.length, "zmian")
if (!APPLY) { console.log("próba — dodaj --apply"); process.exit(0) }
if (existsSync(BACKUP)) throw new Error("kopia już istnieje — zmiany były zastosowane")
writeFileSync(BACKUP, JSON.stringify(kopia, null, 1))
for (const r of kopia) ok(await sb.from(r.t).update(r.nowe).eq("id", r.id), r.id)
console.log("✓ zastosowano, kopia:", BACKUP)
