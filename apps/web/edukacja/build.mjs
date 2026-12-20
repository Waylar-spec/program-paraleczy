// Buduje PDF-y edukacyjne serii v3 z edukacja/teksty.mjs (HTML -> Chrome headless -> PDF).
//   node --env-file=.env.local edukacja/build.mjs                     tylko PDF-y do ../../PDF/edukacja-v3/
//   node --env-file=.env.local edukacja/build.mjs --upload jak-pracuje  + wgraj wskazane do Supabase i podepnij w bazie
// Wgrany plik: education/edukacja-v3/<slug>.pdf. Dokument z "replaces" podmienia plik i nazwę istniejącego materiału
// (stare wartości -> docs/audyt/edukacja-v3-backup.json), pozostałe dodaje jako nowy materiał w bibliotece.
import { execFileSync } from "node:child_process"
import { mkdirSync, writeFileSync, readFileSync, existsSync } from "node:fs"
import { fileURLToPath } from "node:url"
import { createClient } from "@supabase/supabase-js"
import pg from "pg"
import { DOCS } from "./teksty.mjs"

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
  if (b.steps) return `<ol class="steps">${b.steps.map((s, i) => `<li><span class="n">${i + 1}</span><div><b>${esc(s.t)}</b><span>${esc(s.d)}</span></div></li>`).join("")}</ol>`
  if (b.table) return `<table><thead><tr>${b.table.head.map((h) => `<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>${b.table.rows.map((r) => `<tr>${r.map((c, i) => (i ? `<td>${esc(c)}</td>` : `<th>${esc(c)}</th>`)).join("")}</tr>`).join("")}</tbody></table>`
  if (b.flags) return `<div class="flags"><b>Kiedy pilnie do lekarza</b><span>Ta metoda nie zastępuje lekarza. Zgłoś się od razu, jeśli pojawi się:</span><ul>${b.flags.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>`
  throw new Error("nieznany blok " + JSON.stringify(b))
}

const html = (d) => `<!DOCTYPE html><html lang="pl"><head><meta charset="utf-8"><title>${esc(d.name)}</title><link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;700&family=Outfit:wght@500;600;700;800&display=block" rel="stylesheet">
<style>
@page { size: A4; margin: 15mm 16mm 17mm; }
* { box-sizing: border-box; }
body { font-family: "DM Sans", "Segoe UI", Arial, sans-serif; color: #1a1a2e; font-size: 10.6pt; line-height: 1.5; margin: 0; }
.top { display: flex; justify-content: space-between; align-items: baseline; border-bottom: 2px solid #2d6ae0; padding-bottom: 6px; margin-bottom: 16px; }
.brand { display: flex; align-items: center; gap: 7px; font-family: "Outfit", "Segoe UI", sans-serif; font-weight: 600; font-size: 12.5pt; color: #1a1a2e; } .brand img { width: 26px; height: 26px; }
.kicker { color: #8a8a8a; font-size: 8.5pt; text-transform: uppercase; letter-spacing: .06em; }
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
thead th { background: #1a1a2e; color: #fff; font-weight: 600; } thead th:last-child { background: #2d6ae0; }
tbody th { color: #6a6a70; font-weight: 600; width: 22%; } tbody td:last-child { font-weight: 600; }
ol.steps { list-style: none; padding: 0; margin: 6px 0 8px; }
ol.steps li { display: flex; gap: 11px; margin-bottom: 8px; break-inside: avoid; }
ol.steps .n { flex: 0 0 24px; height: 24px; border-radius: 50%; background: #2d6ae0; color: #fff; font-weight: 700; display: flex; align-items: center; justify-content: center; font-size: 10pt; }
ol.steps b { display: block; } ol.steps span { color: #3d3d42; }
.flags { border: 1.5px solid #2d6ae0; border-radius: 10px; padding: 10px 14px; margin-top: 18px; break-inside: avoid; font-size: 9.8pt; }
.flags b { display: block; color: #2558c5; } .flags ul { margin: 4px 0 0; }
.foot b { color: #1a1a2e; }
.foot { margin-top: 18px; padding-top: 8px; border-top: 1px solid #e6e6e9; color: #8a8a8a; font-size: 8.5pt; }
</style></head><body>
<div class="top"><span class="brand"><img src="${LOGO}" alt="">Para Leczy</span><span class="kicker">${esc(d.kicker)}</span></div>
<h1>${esc(d.title)}</h1><p class="lead">${esc(d.lead)}</p>
${d.blocks.map(block).join("\n")}
<div class="foot"><b>Para Leczy</b> — Gabinet Fizjoterapii i Rehabilitacji · mgr Wojciech Dymek · ul. Wyszyńskiego 2/5, Łomża · tel. 665 064 377 · paraleczy.pl<br>Materiał edukacyjny — nie zastępuje konsultacji lekarskiej.</div>
</body></html>`

mkdirSync(OUT, { recursive: true })
for (const d of DOCS) {
  writeFileSync(`${OUT}${d.slug}.html`, html(d))
  execFileSync(CHROME, ["--headless=new", "--disable-gpu", "--no-pdf-header-footer", "--virtual-time-budget=8000", `--print-to-pdf=${OUT}${d.slug}.pdf`, `file://${OUT}${d.slug}.html`], { stdio: "ignore" })
  console.log("PDF:", `${OUT}${d.slug}.pdf`)
}

const i = process.argv.indexOf("--upload")
if (i > 0) {
  const slugs = process.argv.slice(i + 1)
  const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY)
  const db = new pg.Client({ connectionString: process.env.DATABASE_URL }); await db.connect()
  const q = async (s, a) => (await db.query(s, a)).rows
  const backup = existsSync(backupPath) ? JSON.parse(readFileSync(backupPath, "utf8")) : []
  for (const slug of slugs) {
    const d = DOCS.find((x) => x.slug === slug); if (!d) throw new Error("brak dokumentu " + slug)
    const path = `edukacja-v3/${slug}.pdf`
    const { error } = await sb.storage.from("education").upload(path, readFileSync(`${OUT}${slug}.pdf`), { contentType: "application/pdf", upsert: true, cacheControl: "3600" })
    if (error) throw new Error(`${slug}: ${error.message}`)
    const url = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/education/${path}`
    if (d.replaces) {
      const [old] = await q("select id, name, file_url from educational_content where name in ($1,$2)", [d.replaces, d.name])
      if (!old) throw new Error("nie ma materiału " + d.replaces)
      if (!backup.some((b) => b.id === old.id)) backup.push(old)
      await q("update educational_content set name=$1, file_url=$2 where id=$3", [d.name, url, old.id])
    } else if (!(await q("select 1 from educational_content where name=$1", [d.name])).length) {
      await q("insert into educational_content (practitioner_id, name, type, file_url, body_part) values (null, $1, 'pdf', $2, $3)", [d.name, url, d.body_part])
    } else {
      await q("update educational_content set file_url=$2 where name=$1", [d.name, url])
    }
    console.log("wgrano:", url)
  }
  writeFileSync(backupPath, JSON.stringify(backup, null, 1))
  await db.end()
}
