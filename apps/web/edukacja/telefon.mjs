// Poradniki pacjenta w układzie na telefon: strona ma szerokość ekranu (390 px), tekst 17 px,
// jedna myśl na stronę, wysokość strony dopasowana do treści. Wymaga Chrome (różne rozmiary stron w jednym PDF).
//   node edukacja/telefon.mjs [slug ...]     -> ../../PDF/edukacja-telefon/<slug>.pdf
// Treść: telefon-<slug>.mjs, jeden plik na poradnik. Liczby tylko z przeczytanych źródeł, z podanym źródłem na końcu.
import { execFile } from "node:child_process"
import { promisify } from "node:util"
import { mkdirSync, writeFileSync, readFileSync, readdirSync } from "node:fs"
import { fileURLToPath } from "node:url"
const OUT = fileURLToPath(new URL("../../../PDF/edukacja-telefon/", import.meta.url))
const CHROME = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
const plik = (n, typ) => `data:image/${typ};base64,` + readFileSync(fileURLToPath(new URL(`./assets/${n}`, import.meta.url))).toString("base64")
const LOGO = plik("logo.png", "png")
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
/** **pogrubienie** w tekście; spójniki i zakresy liczb nie zostają na końcu linii */
const t = (s) => esc(s).replace(/(^|[\s(„])([aiouwz]|na|do|że|po|nie|od) (?=\S)/gi, "$1$2\u00a0").replace(/P-DTR/g, "P\u2060-\u2060DTR").replace(/(\d)–(\d)/g, "$1\u2060–\u2060$2").replace(/\*\*(.+?)\*\*/g, "<b>$1</b>")

/** Kręgosłup z boku: kręgi wzdłuż krzywej, z głową. `g` = jak mocno zaokrąglone plecy (0–1). */
function kregoslup(g, x0, kolor) {
  const P = [[0, 190], [10 - 2 * g, 150], [-14 - 16 * g, 95], [4 + 22 * g, 42 + 6 * g]]
  const b = (u) => { const v = 1 - u; return [0, 1].map((i) => v ** 3 * P[0][i] + 3 * v * v * u * P[1][i] + 3 * v * u * u * P[2][i] + u ** 3 * P[3][i]) }
  let out = ""
  for (let i = 0; i < 15; i++) {
    const u = i / 14, [x, y] = b(u), [x2, y2] = b(Math.min(1, u + 0.01)), [x1, y1] = b(Math.max(0, u - 0.01))
    const kat = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI + 90, w = 23 - i * 0.75
    out += `<rect x="${-w / 2}" y="-4" width="${w}" height="8" rx="3" transform="translate(${x0 + x} ${y}) rotate(${kat})" fill="${kolor}"/>`
  }
  const [hx, hy] = b(1)
  return out + `<ellipse cx="${x0 + hx + 9}" cy="${hy - 25}" rx="19" ry="22" fill="none" stroke="${kolor}" stroke-width="3.5"/>`
}

const BLOK = {
  h: (b) => `<h2>${t(b.h)}</h2>`,
  p: (b) => `<p>${t(b.p)}</p>`,
  uwaga: (b) => `<p class="uwaga">${t(b.uwaga)}</p>`,
  lista: (b) => `<ul>${b.lista.map((x) => `<li>${t(x)}</li>`).join("")}</ul>`,
  wniosek: (b) => `<div class="wniosek">${t(b.wniosek)}</div>`,
  liczba: (b) => `<div class="liczba"><strong>${esc(b.liczba)}</strong><span>${t(b.opis)}</span></div>`,
  kroki: (b) => `<ol>${b.kroki.map(([a, d], i) => `<li><i>${i + 1}</i><div><b>${esc(a)}</b>${t(d)}</div></li>`).join("")}</ol>`,
  slupki: (b) => `<figure><figcaption>${t(b.slupki)}</figcaption>${b.dane.map(([n, v, e]) => `<div class="sl"><span>${esc(n)}</span><div><u style="width:${(v / b.max) * 78}%"></u><b>${esc(e)}</b></div></div>`).join("")}</figure>`,
  // Średnia (kropka) i typowy zakres (pasek) na wspólnej osi.
  zakresy: (b) => {
    const X = (v) => 10 + (v / b.max) * 322, H = b.dane.length * 58
    return `<figure><figcaption>${t(b.zakresy)}</figcaption><svg viewBox="0 0 342 ${H + 26}">
${b.os.map((v) => `<line x1="${X(v)}" x2="${X(v)}" y1="0" y2="${H}" stroke="#e1e4ec"/><text x="${X(v)}" y="${H + 19}" text-anchor="middle" class="os">${v}${b.jedn}</text>`).join("")}
${b.dane.map(([n, m, a, z], i) => `<text x="${X(0)}" y="${i * 58 + 17}" class="ety"><tspan font-weight="700">${esc(n)}</tspan></text><rect x="${X(a)}" y="${i * 58 + 28}" width="${X(z) - X(a)}" height="12" rx="6" fill="#a9c4f5"/><circle cx="${X(m)}" cy="${i * 58 + 34}" r="7.5" fill="#2d6ae0" stroke="#fff" stroke-width="2"/><text x="${X(z) + 9}" y="${i * 58 + 39}" class="ety"><tspan font-weight="700">${Math.round(m)}${b.jedn}</tspan></text>`).join("")}</svg>
<p class="klucz"><i class="kr"></i> średnia <i class="pa"></i> typowy zakres</p></figure>`
  },
  tydzien: (b) => `<figure><figcaption>${t(b.tydzien)}</figcaption><table class="tyd"><tr><td></td>${["P", "W", "Ś", "C", "P", "S", "N"].map((d) => `<th>${d}</th>`).join("")}</tr>${b.wiersze.map(([n, dni]) => `<tr><td>${t(n)}</td>${[...dni].map((x) => `<th><i class="${x === "x" ? "on" : ""}"></i></th>`).join("")}</tr>`).join("")}</table></figure>`,
  os: (b) => { const s = b.os.reduce((a, x) => a + x[1], 0); return `<figure><figcaption>${t(b.tytul)}</figcaption><div class="osc">${b.os.map(([, w], i) => `<u class="f${i}" style="flex:${w}">${w}</u>`).join("")}</div>${b.os.map(([n, , d], i) => `<div class="faza"><i class="f${i}"></i><div><b>${esc(n)}</b>${t(d)}</div></div>`).join("")}<p class="klucz">Razem ${s} ${s % 10 > 1 && s % 10 < 5 && (s < 10 || s > 20) ? "tygodnie" : "tygodni"}. O zmianie etapu decyduje fizjoterapeuta.</p></figure>` },
  cwiczenia: (b) => b.cwiczenia.map(([img, n, ile, d]) => `<div class="cw"><img src="${plik(img, "jpeg")}" alt=""><div><b>${esc(n)}</b><em>${esc(ile)}</em><span>${t(d)}</span></div></div>`).join(""),
  sytuacja: (b) => `<div class="syt"><b>${esc(b.sytuacja)}</b><ul>${b.rady.map((x) => `<li>${t(x)}</li>`).join("")}</ul></div>`,
  // `bol: true` = zwykła skala; po operacji lista [[próg, co robić], ...].
  bol: (b) => Array.isArray(b.bol) ? `<div class="bol">${b.bol.map(([a, d], i) => `<div class="${"gyr"[i]}"><b>${t(a)}</b>${t(d)}</div>`).join("")}</div>` : `<div class="bol"><div class="g"><b>0–2 na 10</b>Bezpiecznie. Ćwicz dalej.</div><div class="y"><b>3–5 na 10</b>W porządku, jeśli do rana wraca do normy.</div><div class="r"><b>Powyżej 5</b>Za dużo. Zmniejsz zakres albo opór i napisz do mnie w aplikacji.</div></div>`,
  neuro: (b) => `<div class="neuro">${b.neuro.map((x) => `<p>${t(x)}</p>`).join("")}</div>`,
  // Spokojna ramka na końcu: [od razu, zadzwoń do lekarza].
  lekarz: (b) => `<div class="lek">${["Od razu 112 lub SOR", "Zadzwoń do lekarza"].map((n, i) => `<b>${n}</b><ul>${b.lekarz[i].map((x) => `<li>${t(x)}</li>`).join("")}</ul>`).join("")}</div>`,
  alarm: (b) => `<div class="alarm"><b>${esc(b.alarm)}</b><ul>${b.objawy.map((x) => `<li>${t(x)}</li>`).join("")}</ul></div>`,
  stopka: () => `<div class="stopka"><b>Para Leczy</b>, Gabinet Fizjoterapii i Rehabilitacji<br>mgr Wojciech Dymek<br>ul. Wyszyńskiego 2/5, Łomża, tel. 665 064 377<br>paraleczy.pl<br><br>Materiał edukacyjny. Nie zastępuje konsultacji lekarskiej.</div>`,
  zrodla: (b) => `<ol class="zr">${b.zrodla.map((x) => `<li>${t(x)}</li>`).join("")}</ol>`,
}
const blok = (b) => { const k = Object.keys(b).find((x) => BLOK[x]); if (!k) throw new Error("nieznany blok " + JSON.stringify(b)); return BLOK[k](b) }

const html = (d) => `<!DOCTYPE html><html lang="pl"><head><meta charset="utf-8"><title>${esc(d.tytul)}</title>
<link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;700&family=Outfit:wght@600;700&display=block" rel="stylesheet">
<style>
* { box-sizing: border-box; margin: 0; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
body { width: 390px; font: 400 17px/1.5 "DM Sans", Arial, sans-serif; color: #1a1a2e; }
section { width: 390px; padding: 30px 24px 32px; break-after: page; break-inside: avoid; overflow: hidden; } section:last-child { break-after: auto; }
section > * + * { margin-top: 16px; }
h1, h2, .liczba strong { font-family: "Outfit", Arial, sans-serif; letter-spacing: -.01em; }
h1 { font-size: 36px; line-height: 1.1; font-weight: 700; } h2 { font-size: 27px; line-height: 1.18; font-weight: 700; }
ul { padding-left: 20px; } li + li { margin-top: 8px; } li::marker { color: #2d6ae0; }
.uwaga, .klucz { font-size: 15px; line-height: 1.45; color: #5b6275; }
.okl { box-shadow: 0 1px #1a1a2e; background: #1a1a2e; color: #fff; padding-top: 26px; } .okl .marka { display: flex; align-items: center; gap: 9px; font: 600 18px "Outfit"; } .okl .marka img { width: 30px; }
.okl p { color: #d3d8ea; font-size: 18px; } .okl .prog { font-size: 15px; line-height: 1.4; color: #a9c4f5; } .okl svg { display: block; width: 100%; } .okl svg text { font: 500 15px "DM Sans"; fill: #d3d8ea; }
.wniosek { background: #eaf1fe; border-radius: 16px; padding: 16px 18px; font-weight: 500; }
.liczba { display: flex; align-items: center; gap: 18px; } .liczba strong { font-size: 68px; line-height: 1; color: #2d6ae0; flex: none; }
figure { border: 1px solid #e1e4ec; border-radius: 18px; padding: 18px; } figcaption { font-weight: 700; line-height: 1.35; margin-bottom: 14px; }
figure svg { display: block; width: 100%; } .os { font: 400 14px "DM Sans"; fill: #5b6275; } .ety { font: 400 16px "DM Sans"; fill: #1a1a2e; }
.sl + .sl { margin-top: 14px; } .sl span { display: block; margin-bottom: 5px; } .sl div { display: flex; align-items: center; gap: 9px; } .sl u { height: 22px; background: #2d6ae0; border-radius: 0 4px 4px 0; }
.klucz { margin-top: 12px; } .klucz i { display: inline-block; vertical-align: middle; } .kr { width: 13px; height: 13px; border-radius: 50%; background: #2d6ae0; } .pa { width: 26px; height: 11px; border-radius: 6px; background: #a9c4f5; margin-left: 14px; }
ol { list-style: none; padding: 0; } ol li { display: flex; gap: 14px; } ol li + li { margin-top: 14px; } ol li > i { flex: none; width: 30px; height: 30px; border-radius: 50%; background: #2d6ae0; color: #fff; font: 700 16px/30px "DM Sans"; text-align: center; } ol b { display: block; }
.tyd { width: 100%; border-collapse: collapse; } .tyd td { font-size: 15px; line-height: 1.3; padding: 9px 6px 9px 0; } .tyd th { width: 27px; font-size: 15px; color: #5b6275; font-weight: 500; text-align: center; } .tyd i { display: inline-block; vertical-align: middle; width: 19px; height: 19px; border-radius: 50%; border: 1.5px solid #cfd4e0; } .tyd i.on { background: #2d6ae0; border-color: #2d6ae0; }
.osc { display: flex; gap: 2px; margin-bottom: 16px; } .osc u { text-decoration: none; height: 38px; font: 700 17px/38px "DM Sans"; text-align: center; } .osc u:first-child { border-radius: 8px 0 0 8px; } .osc u:last-child { border-radius: 0 8px 8px 0; }
.f0 { background: #a9c4f5; color: #1a1a2e; } .f1 { background: #2d6ae0; color: #fff; } .f2 { background: #1a1a2e; color: #fff; } .f3 { background: #5b6275; color: #fff; } .f4 { background: #dfe5f2; color: #1a1a2e; }
.faza { display: flex; gap: 11px; margin-top: 12px; } .faza i { flex: none; width: 14px; height: 14px; border-radius: 4px; margin-top: 6px; } .faza b { display: block; }
.cw { border: 1px solid #e1e4ec; border-radius: 18px; overflow: hidden; } .cw img { display: block; width: 100%; height: 172px; object-fit: cover; object-position: top; } .cw div { padding: 14px 18px 16px; } .cw b { font-size: 18px; display: block; } .cw em { font-style: normal; font-weight: 700; color: #2558c5; display: block; margin: 1px 0 4px; }
.syt { border: 1px solid #e1e4ec; border-radius: 18px; padding: 16px 18px; } .syt > b { font: 600 20px/1.25 "Outfit"; display: block; margin-bottom: 8px; }
.bol div { border-radius: 14px; padding: 13px 16px; } .bol div + div { margin-top: 8px; } .bol b { display: block; } .g { background: #e3f9e5; } .y { background: #fff3c4; } .r { background: #ffe3e3; }
.neuro { background: #1a1a2e; color: #fff; border-radius: 18px; padding: 20px; } .neuro p + p { margin-top: 12px; }
.alarm { border: 2px solid #e12d39; border-radius: 18px; padding: 16px 18px; } .alarm > b { color: #c81d25; display: block; margin-bottom: 8px; font-size: 18px; } .alarm li::marker { color: #e12d39; }
.lek { background: #f3f5fa; border-radius: 18px; padding: 18px; } .lek > b { font: 600 20px/1.25 "Outfit"; display: block; margin-bottom: 8px; } .lek ul + b { margin-top: 20px; }
.zr { counter-reset: z; } .zr li { display: block; font-size: 14.5px; line-height: 1.42; color: #40465a; } .zr li + li { margin-top: 10px; } .zr b { display: inline; color: #1a1a2e; }
.stopka { border-top: 1px solid #e1e4ec; padding-top: 14px; font-size: 14.5px; color: #5b6275; } .stopka b { color: #1a1a2e; }
</style></head><body>
<section class="okl"><div class="marka"><img src="${LOGO}" alt="">Para Leczy</div><h1>${t(d.tytul)}</h1><p>${t(d.wstep)}</p>${d.program ? `<p class="prog">Do programu: ${t(d.program)}</p>` : ""}${d.rysunek ? `<svg viewBox="0 -12 342 247">${kregoslup(1, 88, "#8fb2ff")}${kregoslup(0, 246, "#ffffff")}<text x="88" y="225" text-anchor="middle">bardziej zaokrąglone</text><text x="250" y="225" text-anchor="middle">mniej zaokrąglone</text></svg>` : ""}</section>
${d.strony.map((s) => `<section>${s.map(blok).join("\n")}</section>`).join("\n")}
<script>
document.fonts.ready.then(() => { let css = ""; document.querySelectorAll("section").forEach((s, i) => {
  const h = Math.ceil(s.getBoundingClientRect().height); s.style.page = "s" + i; s.style.height = h + "px"
  css += "@page s" + i + " { size: 390px " + (h + 1) + "px; margin: 0 }" })
  const e = document.createElement("style"); e.textContent = css; document.head.append(e) })
</script></body></html>`

/** Składa jeden poradnik do PDF w podanym folderze. */
export async function zbuduj(d, out = OUT) {
  mkdirSync(out, { recursive: true })
  writeFileSync(`${out}${d.slug}.html`, html(d))
  await promisify(execFile)(CHROME, ["--headless=new", "--disable-gpu", "--no-pdf-header-footer", "--virtual-time-budget=8000", `--print-to-pdf=${out}${d.slug}.pdf`, `file://${out}${d.slug}.html`])
  console.log("PDF:", `${out}${d.slug}.pdf`)
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const TU = fileURLToPath(new URL("./", import.meta.url))
  const slugi = process.argv.length > 2 ? process.argv.slice(2) : readdirSync(TU).map((f) => f.match(/^telefon-(.+)\.mjs$/)?.[1]).filter(Boolean)
  await Promise.all(slugi.map(async (s) => zbuduj((await import(`./telefon-${s}.mjs`)).default)))
}
