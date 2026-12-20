// Generuje przewodniki pacjenta (PDF) dla każdego protokołu.
// Uruchom z apps/web:  node --env-file=.env.local protocols-v2/build-guides.mjs
// Wynik: ../../PDF/przewodniki-v2/*.pdf (+ .html do podglądu)
import { createRequire } from "module"
import { execFileSync } from "child_process"
import fs from "fs"
import path from "path"
import { GUIDES, REGION } from "./guides.mjs"
import { NEW_PROTOCOLS, FREQUENCY_DEFAULT, FREQUENCY_OVERRIDES } from "./plan.mjs"
import { NEW_PATHS } from "./plan3.mjs"
import { SURVEYS } from "./surveys.mjs"

const require = createRequire(process.cwd() + "/package.json")
const pg = require("pg")
const OUT = path.resolve(process.cwd(), "../../PDF/przewodniki-v2")
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"

export const slugify = (s) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/ł/g, "l")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 70)

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
const weeks = (n) => `${n} ${n === 1 ? "tydzień" : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? "tygodnie" : "tygodni"}`
const freqLabel = (f) => (f ? `${f}× w tygodniu` : "codziennie")
const cleanPhase = (s) => s.replace(/^\d+\.\s*/u, "").replace(/^(FAZA|Faza)\s*\d+\s*[—–:-]?\s*/u, "").replace(/\s*\(tyg\.[^)]*\)\s*$/u, "") || s

function frequencyFor(protocolName, order) {
  for (const o of FREQUENCY_OVERRIDES) {
    if (!protocolName.includes(o.protocol)) continue
    if ("all" in o) return o.all
    if (o.phases && order in o.phases) return o.phases[order]
  }
  return FREQUENCY_DEFAULT(order)
}

function promLabel(prom) {
  if (!prom) return null
  const s = SURVEYS.find((x) => x.key === prom)
  return s ? s.name : prom
}

const LOGO = "data:image/png;base64," + fs.readFileSync(new URL("../edukacja/assets/logo.png", import.meta.url)).toString("base64")
const FONTS = '<link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;700&family=Outfit:wght@500;600;700&display=block" rel="stylesheet">'

function html(p, g) {
  const region = REGION[g.region]
  const proms = [promLabel(g.prom), promLabel(g.extraProm)].filter(Boolean)
  const totalWeeks = p.phases.reduce((a, f) => a + (f.duration_weeks ?? 0), 0)
  return `<!DOCTYPE html><html lang="pl"><head><meta charset="utf-8"><title>${esc(p.name)}</title>${FONTS}
<style>
@page { size: A4; margin: 14mm 15mm 16mm; }
* { box-sizing: border-box; }
body { font-family: "DM Sans", "Segoe UI", Arial, sans-serif; color: #1a1a2e; font-size: 10.2pt; line-height: 1.45; margin: 0; }
.top { display: flex; justify-content: space-between; align-items: baseline; border-bottom: 2px solid #2d6ae0; padding-bottom: 6px; margin-bottom: 14px; }
.brand { display: flex; align-items: center; gap: 7px; font-family: "Outfit", sans-serif; font-weight: 600; color: #1a1a2e; font-size: 12.5pt; } .brand img { width: 26px; height: 26px; }
.kind { color: #6b7785; font-size: 9pt; }
h1, h2 { font-family: "Outfit", "Segoe UI", sans-serif; }
h1 { font-size: 21pt; line-height: 1.15; margin: 0 0 4px; color: #1a1a2e; font-weight: 700; }
.sub { color: #52606d; margin: 0 0 14px; font-size: 10pt; }
h2 { font-size: 11.5pt; color: #2d6ae0; margin: 16px 0 6px; text-transform: uppercase; letter-spacing: .03em; }
p { margin: 0 0 8px; }
.facts { background: #eef3fd; border-radius: 8px; padding: 10px 14px; margin: 10px 0; }
.facts li { margin: 3px 0; }
ul { margin: 0; padding-left: 18px; }
.phase { border-left: 3px solid #2d6ae0; padding: 4px 0 4px 12px; margin: 0 0 10px; break-inside: avoid; }
.phase .h { font-weight: 700; color: #1a1a2e; }
.phase .m { color: #6b7785; font-size: 9pt; margin-left: 6px; font-weight: 400; }
.phase p { margin: 3px 0 0; }
.lights { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin: 6px 0 4px; break-inside: avoid; }
.light { border-radius: 8px; padding: 8px 10px; font-size: 9.3pt; }
.g { background: #e3f9e5; } .y { background: #fff3c4; } .r { background: #ffe3e3; }
.light b { display: block; margin-bottom: 2px; }
.two { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; break-inside: avoid; }
.box { border: 1px solid #d9e2ec; border-radius: 8px; padding: 10px 12px; }
.alert { border: 1.5px solid #e12d39; border-radius: 8px; padding: 10px 12px; break-inside: avoid; margin-top: 12px; }
.alert h2 { color: #c81d25; margin-top: 0; }
.neuro { background: #1a1a2e; color: #fff; border-radius: 10px; padding: 11px 14px; margin: 12px 0; break-inside: avoid; }
.neuro b { font-family: "Outfit", sans-serif; display: block; color: #8fb2ff; margin-bottom: 3px; font-size: 10.5pt; }
.foot { margin-top: 16px; color: #829ab1; font-size: 8pt; border-top: 1px solid #d9e2ec; padding-top: 6px; }
</style></head><body>
<div class="top"><span class="brand"><img src="${LOGO}" alt="">Para Leczy</span><span class="kind">Przewodnik pacjenta</span></div>
<h1>${esc(p.name)}</h1>
<p class="sub">Program ćwiczeń domowych · ${p.phases.length} ${p.phases.length < 5 ? "fazy" : "faz"} · ok. ${weeks(totalWeeks)}</p>

<h2>Co się dzieje?</h2>
<p>${esc(g.about)}</p>
<div class="facts"><ul>${g.facts.map((f) => `<li>${esc(f)}</li>`).join("")}</ul></div>

<div class="neuro"><b>Dlaczego praca z układem nerwowym + ćwiczenia</b>Ból i ograniczony ruch to nie tylko stan tkanek — to także decyzja układu nerwowego, który włącza ochronę: napina jedne mięśnie, wyłącza inne. Bywa, że trzyma ją dłużej, niż trzeba, np. przez stary uraz, bliznę albo przeciążenie w zupełnie innym miejscu. Na wizytach pracuję metodą P-DTR: szukam tych źródeł i wyłączam niepotrzebną ochronę. Ćwiczenia z programu utrwalają zmianę — przecierają nową, prawidłową drogę ruchu. Dlatego regularność jest ważniejsza niż intensywność.</div>

<h2>Jak przebiega program</h2>
${p.phases
  .map(
    (f, i) => `<div class="phase"><div class="h">Faza ${i + 1}: ${esc(cleanPhase(f.name))}<span class="m">${weeks(f.duration_weeks)} · ${freqLabel(f.sessions_per_week === undefined ? frequencyFor(p.name, i + 1) : f.sessions_per_week)}</span></div>${f.patient_intro ? `<p>${esc(f.patient_intro)}</p>` : ""}</div>`,
  )
  .join("")}
<p style="color:#52606d;font-size:9.3pt">Fazy zmienia fizjoterapeuta — na podstawie Twoich postępów, bólu i regularności, nie tylko kalendarza. Nowy zestaw ćwiczeń pojawi się w aplikacji automatycznie.</p>

<h2>Ile bólu jest w porządku?</h2>
<div class="lights">
<div class="light g"><b>0–2 / 10 · bezpiecznie</b>Ćwicz dalej, możesz stopniowo zwiększać trudność.</div>
<div class="light y"><b>3–5 / 10 · akceptowalne</b>W porządku, jeśli ból wraca do normy do następnego ranka.</div>
<div class="light r"><b>powyżej 5 / 10 · za dużo</b>Zmniejsz zakres, liczbę powtórzeń lub opór. Zgłoś to w aplikacji.</div>
</div>

<div class="two" style="margin-top:12px">
<div class="box"><h2 style="margin-top:0">Czego potrzebujesz</h2><ul>
<li>guma oporowa (taśma) i miniband — w 2–3 oporach</li>
<li>krzesło bez podłokietników, ściana, kawałek podłogi</li>
<li>stopień lub najniższy schodek</li>
<li>ręcznik, plecak (do zwiększania obciążenia)</li>
</ul></div>
<div class="box"><h2 style="margin-top:0">Zanim zaczniesz</h2>
<p>W aplikacji czeka krótka ankieta wstępna${proms.length ? ` oraz kwestionariusz <b>${proms.map(esc).join("</b> i <b>")}</b>` : ""}. Wypełnij je przed pierwszym treningiem — po zakończeniu programu porównamy wyniki i zobaczysz realny postęp.</p>
<p style="margin:0">Po każdej sesji zaznacz ból i trudność. To dla fizjoterapeuty najważniejsza informacja przy zmianie fazy.</p></div>
</div>

<div class="alert"><h2>Skontaktuj się pilnie, jeśli wystąpi</h2><ul>${region.redFlags.map((r) => `<li>${esc(r)}</li>`).join("")}</ul></div>

<p class="foot">Para Leczy — Gabinet Fizjoterapii i Rehabilitacji · mgr Wojciech Dymek · ul. Wyszyńskiego 2/5, Łomża · tel. 665 064 377 · paraleczy.pl<br>Materiał edukacyjny do programu ćwiczeń prowadzonego przez fizjoterapeutę. Nie zastępuje konsultacji lekarskiej. W razie wątpliwości napisz do fizjoterapeuty przez czat w aplikacji.</p>
</body></html>`
}

async function main() {
  const c = new pg.Client({ connectionString: process.env.DATABASE_URL })
  await c.connect()
  const rows = (
    await c.query(
      `select p.id, p.name, f."order", f.name phase, f.duration_weeks, f.patient_intro, t.sessions_per_week
       from rehabilitation_protocols p join protocol_phases f on f.protocol_id = p.id
       left join program_templates t on t.id = f.template_id order by p.name, f."order"`,
    )
  ).rows
  await c.end()
  const protos = new Map()
  for (const r of rows) {
    if (!protos.has(r.name)) protos.set(r.name, { name: r.name, phases: [] })
    protos.get(r.name).phases.push({ name: r.phase, duration_weeks: r.duration_weeks, patient_intro: r.patient_intro, sessions_per_week: r.sessions_per_week })
  }
  for (const n of [...NEW_PROTOCOLS, ...NEW_PATHS]) if (!protos.has(n.name)) protos.set(n.name, n)

  fs.mkdirSync(OUT, { recursive: true })
  const manifest = []
  for (const p of protos.values()) {
    const g = GUIDES.find((x) => p.name.includes(x.match))
    if (!g) {
      console.log("BRAK przewodnika:", p.name)
      continue
    }
    const slug = slugify(p.name)
    const htmlPath = path.join(OUT, `${slug}.html`)
    const pdfPath = path.join(OUT, `${slug}.pdf`)
    fs.writeFileSync(htmlPath, html(p, g))
    execFileSync(CHROME, ["--headless=new", "--disable-gpu", "--no-pdf-header-footer", "--virtual-time-budget=8000", `--print-to-pdf=${pdfPath}`, `file://${htmlPath}`], { stdio: "ignore" })
    manifest.push({ protocol: p.name, slug, file: pdfPath })
    console.log("✓", slug)
  }
  fs.writeFileSync(path.join(OUT, "manifest.json"), JSON.stringify(manifest, null, 2))
}

if (process.argv[1] && process.argv[1].endsWith("build-guides.mjs")) main().catch((e) => { console.error(e); process.exit(1) })
