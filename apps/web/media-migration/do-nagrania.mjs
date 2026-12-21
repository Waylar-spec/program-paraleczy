// Generuje docs/media-r2/DO_NAGRANIA.md i do_nagrania.csv — ćwiczenia z szablonów, które wciąż mają cudze nagranie albo Vimeo.
//   node --env-file=.env.local media-migration/do-nagrania.mjs
import { createRequire } from "module"
import { fileURLToPath } from "node:url"
const OUT = fileURLToPath(new URL("../../../docs/media-r2/", import.meta.url))
import { writeFileSync } from "fs"
const pg = createRequire(process.cwd() + "/package.json")("pg")
const c = new pg.Client({ connectionString: process.env.DATABASE_URL }); await c.connect()
const rows = (await c.query(`select e.name, e.name_en, coalesce(nullif(e.body_part,''),'Inne') body, e.description,
  case when coalesce(e.video_url,'') like '%vimeo%' then 'vimeo' when coalesce(e.video_url,'') like '%youtube%' then 'youtube' else 'physitrack' end src,
  count(distinct i.template_id)::int tpl,
  (select count(distinct pp.patient_id) from patient_program_items pi join patient_programs pp on pp.id=pi.program_id where pi.exercise_id=e.id and pp.status='active')::int pat
 from exercises e join program_template_items i on i.exercise_id=e.id
 where (coalesce(e.animated_gif_url,e.thumbnail_url,e.video_url,'') like '%physitrack%' or coalesce(e.animated_gif_url,'') like '%exercise-media/gifs%' or coalesce(e.video_url,'') ~ 'vimeo|youtube')
   and coalesce(e.animated_gif_url,'') not like '%cdn.fizjofy.pl%'
 group by e.id order by 1`)).rows
// ćwiczenia bez żadnego filmu — poprzednia wersja listy ich nie widziała
const bez = (await c.query(`select e.name, coalesce(nullif(e.body_part,''),'Inne') body, e.description, count(distinct i.template_id)::int tpl,
  (select count(distinct pp.patient_id) from patient_program_items pi join patient_programs pp on pp.id=pi.program_id where pi.exercise_id=e.id and pp.status='active')::int pat
 from exercises e join program_template_items i on i.exercise_id=e.id
 where coalesce(e.animated_gif_url,'')='' and coalesce(e.video_url,'')='' and coalesce(e.thumbnail_url,'') not like '%physitrack%'
 group by e.id order by 4 desc, 5 desc`)).rows
// ćwiczenia, których w ogóle nie ma w bibliotece, a brakuje ich w protokołach (przegląd szablonów)
const NOWE = [
  ["Ekscentryczne opuszczanie pięty — kolano ugięte", "Achilles F2, shin splints F2", "Stań przodem stóp na schodku, kolano lekko ugięte przez cały ruch. Wejdź obiema nogami, opuść piętę na jednej przez 3 s."],
  ["Wspięcie na palce z ręcznikiem pod palcami (Rathleff)", "Rozcięgno podeszwowe F2", "Zwinięty ręcznik pod palcami na schodku. 3 s w górę, 2 s pauza, 3 s w dół."],
  ["Kolano do ściany (mobilność kostki)", "Skręcenie kostki F1–F2", "Stopa przy ścianie, pięta na podłodze. Dosuń kolano do ściany bez odrywania pięty, stopniowo odsuwaj stopę."],
  ["Odwodzenie nogi w leżeniu na plecach", "Endoproteza biodra F1", "Leżąc na plecach, przesuń prostą nogę w bok po podłożu i wróć do osi. Palce w górę, bez przekraczania linii środka."],
  ["Przysiad hiszpański (opcjonalnie)", "Kolano skoczka F1–F2", "Mocna guma za kolanami zaczepiona z przodu. Usiądź w tył z pionową piszczelą i utrzymaj."],
]
await c.end()
const score = r => r.tpl * 2 + r.pat + (r.src === "vimeo" ? 100 : 0)
rows.sort((a, b) => score(b) - score(a))
const short = d => (d || "").replace(/\s+/g, " ").split(/(?<=[.!?])\s/).slice(0, 2).join(" ").slice(0, 220)
const prio = r => r.src === "vimeo" ? "🔴 do 6.01" : score(r) >= 14 ? "A" : score(r) >= 6 ? "B" : "C"
let md = `# Ćwiczenia do nagrania / wygenerowania — stan ${new Date().toLocaleDateString("pl-PL")}\n\n`
md += `Ćwiczenia w szablonach, które nadal pokazują cudze nagranie (Physitrack, YouTube) albo Twoje filmy na Vimeo.\n`
md += `Priorytet: 🔴 = Twoje filmy na Vimeo, Vimeo wyłącza je 6.01.2027 — pobrać albo nagrać od nowa · A = dużo szablonów lub pacjentów · B = średnio · C = pojedyncze.\n`
md += `Kolumny: szablony = w ilu szablonach jest ćwiczenie, pacjenci = ilu pacjentów ma je teraz w aktywnym programie.\n\n`
md += `Razem: ${rows.length} ćwiczeń — 🔴 ${rows.filter(r => prio(r) === "🔴 do 6.01").length}, A ${rows.filter(r => prio(r) === "A").length}, B ${rows.filter(r => prio(r) === "B").length}, C ${rows.filter(r => prio(r) === "C").length}.\n\n`
md += `## Najpierw (🔴 i A)\n\n| # | Ćwiczenie | Okolica | Szablony | Pacjenci | Źródło | Jak wygląda ruch |\n|---|---|---|---|---|---|---|\n`
let nA = 0
rows.filter(r => ["🔴 do 6.01", "A"].includes(prio(r))).forEach((r, i) => {
  md += `| ${prio(r) === "A" ? ++nA : "🔴"} | **${r.name}**${r.name_en ? ` _(${r.name_en})_` : ""} | ${r.body} | ${r.tpl} | ${r.pat} | ${r.src} | ${short(r.description).replace(/\|/g, "/")} |\n`
})
md += `\n## Nowe — brakuje ich w bibliotece\n\n| Ćwiczenie | Gdzie wejdzie | Jak wygląda ruch |\n|---|---|---|\n`
for (const n of NOWE) md += `| **${n[0]}** | ${n[1]} | ${n[2]} |\n`
md += `\n## Bez żadnego filmu (${bez.length})\n\nCzęść to opisy (spacer, bieganie, porady) i film nie jest im potrzebny.\n\n| Ćwiczenie | Okolica | Szablony | Pacjenci | Opis |\n|---|---|---|---|---|\n`
for (const r of bez) md += `| **${r.name}** | ${r.body} | ${r.tpl} | ${r.pat} | ${short(r.description).replace(/\|/g, "/")} |\n`
const groups = {}
for (const r of rows.filter(r => ["B", "C"].includes(prio(r)))) (groups[r.body] ??= []).push(r)
md += `\n## Reszta według okolicy (B, C)\n`
for (const [body, list] of Object.entries(groups).sort((a, b) => b[1].length - a[1].length)) {
  md += `\n### ${body} (${list.length})\n\n| Prio | Ćwiczenie | Szablony | Pacjenci | Jak wygląda ruch |\n|---|---|---|---|---|\n`
  for (const r of list) md += `| ${prio(r)} | **${r.name}**${r.name_en ? ` _(${r.name_en})_` : ""} | ${r.tpl} | ${r.pat} | ${short(r.description).replace(/\|/g, "/")} |\n`
}
writeFileSync(OUT + "DO_NAGRANIA.md", md)
const esc = s => `"${String(s ?? "").replace(/"/g, "'")}"`
writeFileSync(OUT + "do_nagrania.csv", ["priorytet;nazwa;nazwa_en;okolica;zrodlo;szablony;aktywni_pacjenci;opis_ruchu", ...rows.map(r => [prio(r), r.name, r.name_en, r.body, r.src, r.tpl, r.pat, short(r.description)].map(esc).join(";")), ...NOWE.map(n => ["NOWE", n[0], "", n[1], "brak", "", "", n[2]].map(esc).join(";")), ...bez.map(r => ["BEZ FILMU", r.name, "", r.body, "brak", r.tpl, r.pat, short(r.description)].map(esc).join(";"))].join("\n"))
console.log('bez filmu', bez.length, 'nowe', NOWE.length)
console.log(rows.length, ["🔴 do 6.01", "A", "B", "C"].map(p => p + ":" + rows.filter(r => prio(r) === p).length).join(" "))
console.log(rows.filter(r => ["🔴 do 6.01","A"].includes(prio(r))).map(r => `${prio(r)} ${r.name} (${r.tpl}/${r.pat})`).join("\n"))
