// Buduje PDF-y edukacyjne serii v3 z edukacja/teksty*.mjs (HTML -> PDF). Składa Chrome, a gdy go nie ma — Safari
// przez protocols-v2/html2pdf.swift (tak samo jak przewodniki).
//   node --env-file=.env.local edukacja/build.mjs [slug ...]            tylko PDF-y do ../../PDF/edukacja-v3/ (bez slugów: wszystkie)
//   node --env-file=.env.local edukacja/build.mjs --upload [slug ...]   + wgraj do Supabase i podepnij w bibliotece
// Wgrany plik: education/edukacja-v3/<slug>.pdf. Dokument z "replaces" podmienia plik i nazwę istniejącego materiału
// (to samo id, więc przypisania zostają; stare wartości -> docs/audyt/edukacja-v3-backup.json), pozostałe dodaje do biblioteki.
import { execFile, execFileSync } from "node:child_process"
import { promisify } from "node:util"
import os from "node:os"
import path from "node:path"
import { mkdirSync, writeFileSync, readFileSync, existsSync } from "node:fs"
import { fileURLToPath } from "node:url"
import { createClient } from "@supabase/supabase-js"
import { DOCS as DOCS_1 } from "./teksty.mjs"
import { DOCS_2 } from "./teksty-2.mjs"
import { DOCS_3 } from "./teksty-3.mjs"

const DOCS = [...DOCS_1, ...DOCS_2, ...DOCS_3]

const OUT = fileURLToPath(new URL("../../../PDF/edukacja-v3/", import.meta.url))
const backupPath = fileURLToPath(new URL("../../../docs/audyt/edukacja-v3-backup.json", import.meta.url))
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
const LOGO = "data:image/png;base64," + readFileSync(fileURLToPath(new URL("./assets/logo.png", import.meta.url))).toString("base64")
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")

const block = (b) => {
  if (b.h2) return `<h2>${esc(b.h2)}</h2>`
  if (b.p) return `<p class="${b.small ? "small" : ""}">${esc(b.p)}</p>`
  if (b.callout) return `<div class="callout">${b.callout.title ? `<b>${esc(b.callout.title)}</b>` : ""}<span>${esc(b.callout.text)}</span></div>`
  if (b.list) return `<ul>${b.list.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`
  if (b.steps) return `<ol class="steps">${b.steps.map((s, i) => `<li><span class="n">${i + 1 + (b.od ?? 0)}</span><div><b>${esc(s.t)}</b><span>${esc(s.d)}</span></div></li>`).join("")}</ol>`
  if (b.table) return `<table><thead><tr>${b.table.head.map((h) => `<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>${b.table.rows.map((r) => `<tr>${r.map((c, i) => (i ? `<td>${esc(c)}</td>` : `<th>${esc(c)}</th>`)).join("")}</tr>`).join("")}</tbody></table>`
  if (b.myths) return `<table class="myths"><thead><tr><th>Często słyszysz</th><th>Jak jest naprawdę</th></tr></thead><tbody>${b.myths.map(([m, f]) => `<tr><td>${esc(m)}</td><td>${esc(f)}</td></tr>`).join("")}</tbody></table>`
  if (b.pain) return `<div class="pain"><h2>Ile bólu przy ćwiczeniach jest w porządku?</h2><div class="lights"><div class="g"><b>0–2 na 10: bezpiecznie</b>Ćwicz dalej, możesz stopniowo dokładać.</div><div class="y"><b>3–5 na 10: akceptowalne</b>W porządku, jeśli do następnego ranka wraca do normy.</div><div class="r"><b>Powyżej 5: za dużo</b>Zmniejsz zakres, powtórzenia lub opór i zgłoś to w aplikacji.</div></div></div>`
  if (b.flags) return `<div class="flags"><b>${esc(b.title ?? "Kiedy pilnie do lekarza")}</b><span>${esc(b.intro ?? "Zgłoś się od razu, jeśli pojawi się:")}</span><ul>${b.flags.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>`
  throw new Error("nieznany blok " + JSON.stringify(b))
}

// Nagłówek zawsze razem z początkiem tego, co zapowiada (przy długich krokach: z dwoma pierwszymi), żeby nie zostawał sam na dole strony.
const uloz = (blocks) => {
  let out = ""
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i], n = blocks[i + 1]
    if (!b.h2 || !n || n.h2) { out += block(b); continue }
    i++
    if (n.steps) out += `<div class="razem">${block(b)}${block({ steps: n.steps.slice(0, 2) })}</div>${block({ steps: n.steps.slice(2), od: 2 })}`
    else out += `<div class="razem">${block(b)}${block(n)}</div>`
  }
  return out
}

const html = (d) => `<!DOCTYPE html><html lang="pl"><head><meta charset="utf-8"><title>${esc(d.name)}</title><link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;700&family=Outfit:wght@500;600;700;800&display=block" rel="stylesheet">
<style>
@page { size: A4; margin: 15mm 16mm 17mm; }
* { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
body { font-family: "DM Sans", "Segoe UI", Arial, sans-serif; color: #1a1a2e; font-size: 10.6pt; line-height: 1.5; margin: 0; }
.top { display: flex; justify-content: space-between; align-items: baseline; border-bottom: 2px solid #2d6ae0; padding-bottom: 6px; margin-bottom: 16px; }
.brand { display: flex; align-items: center; gap: 7px; font-family: "Outfit", "Segoe UI", sans-serif; font-weight: 600; font-size: 12.5pt; color: #1a1a2e; } .brand img { width: 26px; height: 26px; }
.kind { color: #5b6673; font-size: 9pt; }
h1, h2, .callout b, ol.steps b, .flags b, thead th { font-family: "Outfit", "Segoe UI", sans-serif; }
h1 { font-size: 23pt; font-weight: 700; line-height: 1.12; margin: 0 0 8px; letter-spacing: -.01em; }
.lead { font-size: 11.5pt; color: #4a4a4f; margin: 0 0 6px; }
h2 { font-size: 13pt; margin: 20px 0 6px; padding-left: 9px; border-left: 3px solid #2d6ae0; break-after: avoid; }
p { margin: 0 0 8px; } p.small { color: #6a6a70; font-size: 9.6pt; }
ul { margin: 0 0 8px; padding-left: 18px; } li { margin-bottom: 4px; }
.callout { background: #eef3fd; border-radius: 10px; padding: 10px 14px; margin: 10px 0 12px; break-inside: avoid; }
.callout b { display: block; color: #2558c5; margin-bottom: 2px; }
table { width: 100%; border-collapse: collapse; margin: 8px 0 6px; font-size: 9.8pt; break-inside: avoid; }
th, td { text-align: left; vertical-align: top; padding: 7px 9px; border-bottom: 1px solid #e6e6e9; }
thead th { color: #1a1a2e; font-weight: 600; border-bottom: 1.5px solid #2d6ae0; }
tbody th { font-weight: 700; width: 22%; }
ol.steps { list-style: none; padding: 0; margin: 6px 0 8px; }
ol.steps li { display: flex; gap: 11px; margin-bottom: 8px; break-inside: avoid; }
ol.steps .n { flex: 0 0 24px; height: 24px; border-radius: 50%; background: #2d6ae0; color: #fff; font-weight: 700; display: flex; align-items: center; justify-content: center; font-size: 10pt; }
ol.steps b { display: block; } ol.steps span { color: #3d3d42; }
.flags { border: 1.5px solid #e12d39; border-radius: 10px; padding: 10px 14px; margin-top: 18px; break-inside: avoid; font-size: 9.8pt; }
.flags b { display: block; color: #c81d25; } .flags ul { margin: 4px 0 0; }
.foot b { color: #1a1a2e; }
.foot { margin-top: 18px; padding-top: 8px; border-top: 1px solid #e6e6e9; color: #5b6673; font-size: 8.5pt; break-inside: avoid; }
.myths td:first-child { width: 36%; color: #5b6673; } .myths tbody td:last-child { font-weight: 400; } .myths tr, .steps li { break-inside: avoid; }
.razem, .pain { display: inline-block; width: 100%; break-inside: avoid; vertical-align: top; } li { break-inside: avoid; } p { orphans: 2; widows: 2; } .razem h2 { margin-top: 13px; } .razem ol.steps { margin-bottom: 0; } .razem + ol.steps { margin-top: 0; }
body.ciasno { font-size: 10pt; line-height: 1.42; } .ciasno .lead { font-size: 10.8pt; } .ciasno td, .ciasno th { padding-top: 4px; padding-bottom: 4px; } .ciasno .razem h2 { margin-top: 9px; } .lights { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin: 6px 0 8px; font-size: 9.6pt; }
.lights div { border-radius: 8px; padding: 8px 10px; } .lights b { display: block; } .lights .g { background: #e3f9e5; } .lights .y { background: #fff3c4; } .lights .r { background: #ffe3e3; }
</style></head><body${d.ciasno ? ' class="ciasno"' : ""}>
<div class="top"><span class="brand"><img src="${LOGO}" alt="">Para Leczy</span><span class="kind">Materiał edukacyjny</span></div>
<h1>${esc(d.title)}</h1><p class="lead">${esc(d.lead)}</p>
${uloz(d.blocks)}
<div class="foot"><b>Para Leczy</b> — Gabinet Fizjoterapii i Rehabilitacji, mgr Wojciech Dymek<br>ul. Wyszyńskiego 2/5, Łomża, tel. 665 064 377, paraleczy.pl<br>Materiał edukacyjny — nie zastępuje konsultacji lekarskiej.</div>
</body></html>`

const args = process.argv.slice(2)
const slugs = args.filter((a) => !a.startsWith("--"))
const brak = slugs.filter((x) => !DOCS.some((d) => d.slug === x))
if (brak.length) throw new Error("brak dokumentu: " + brak.join(", "))
const docs = slugs.length ? DOCS.filter((d) => slugs.includes(d.slug)) : DOCS

mkdirSync(OUT, { recursive: true })
const run = promisify(execFile)
const chrome = existsSync(CHROME)
const swiftBin = path.join(os.tmpdir(), "html2pdf-edukacja-bin")
if (!chrome) execFileSync("swiftc", ["-O", fileURLToPath(new URL("../protocols-v2/html2pdf.swift", import.meta.url)), "-o", swiftBin])
for (let i = 0; i < docs.length; i += 4) {
  await Promise.all(docs.slice(i, i + 4).map(async (d) => {
    const wejscie = `${OUT}${d.slug}.html`, wyjscie = `${OUT}${d.slug}.pdf`
    writeFileSync(wejscie, html(d))
    if (chrome) await run(CHROME, ["--headless=new", "--disable-gpu", "--no-pdf-header-footer", "--virtual-time-budget=8000", `--print-to-pdf=${wyjscie}`, `file://${wejscie}`])
    else await run(swiftBin, [wejscie, wyjscie], { timeout: 60000 })
    console.log("PDF:", d.slug)
  }))
}

if (args.includes("--upload")) {
  const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } })
  const ok = ({ data, error }, co) => { if (error) throw new Error(`${co}: ${error.message}`); return data }
  const backup = existsSync(backupPath) ? JSON.parse(readFileSync(backupPath, "utf8")) : []
  for (const d of docs) {
    const plik = `edukacja-v3/${d.slug}.pdf`
    ok(await sb.storage.from("education").upload(plik, readFileSync(`${OUT}${d.slug}.pdf`), { contentType: "application/pdf", upsert: true, cacheControl: "3600" }), d.slug)
    const file_url = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/education/${plik}`
    const rows = ok(await sb.from("educational_content").select("id, name, file_url, body_part").in("name", [d.name, d.replaces].filter(Boolean)), d.slug)
    if (rows.length > 1) throw new Error(`${d.slug}: dwa materiały o tej nazwie`)
    if (rows[0]) {
      if (!backup.some((b) => b.id === rows[0].id)) { backup.push(rows[0]); writeFileSync(backupPath, JSON.stringify(backup, null, 1)) }
      ok(await sb.from("educational_content").update({ name: d.name, file_url, body_part: rows[0].body_part ?? d.body_part }).eq("id", rows[0].id), d.slug)
    } else if (d.replaces) throw new Error("nie ma materiału " + d.replaces)
    else ok(await sb.from("educational_content").insert({ practitioner_id: null, name: d.name, type: "pdf", file_url, body_part: d.body_part }), d.slug)
    console.log("wgrano:", d.slug)
  }
}
