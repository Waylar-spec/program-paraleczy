// Dodaje nowości Formeds do tabeli supplements (źródło: docs/audyt/formeds-nowosci/*.json, Shopify /products/<handle>.js).
//   node --env-file=.env.local media-migration/suple-nowosci.mjs             dodaj
//   node --env-file=.env.local media-migration/suple-nowosci.mjs --rollback  usuń dodane (tylko nieprzypisane nikomu)
// Opisy pisane ręcznie: krótko i rzeczowo, bez tekstów marketingowych ze sklepu.
import { readFileSync, readdirSync } from "node:fs"
import { fileURLToPath } from "node:url"
import pg from "pg"

const DIR = fileURLToPath(new URL("../../../docs/audyt/formeds-nowosci/", import.meta.url))
const OPISY = {
  "antykoncepcja-w-trakcie-i-po": "Zestaw 2 suplementów: female formula post-pill rebalance i hormonal balance, dla kobiet stosujących antykoncepcję hormonalną lub po jej odstawieniu.",
  "bicaps-citicoline": "Cytykolina (CDP-cholina) — naturalnie występujący w organizmie związek, źródło choliny i cytydyny.",
  "bicaps-lactoferrin": "Laktoferyna z mleka krowiego, 150 mg w kapsułce — białko naturalnie obecne w mleku i siarze, wiążące jony żelaza. Nie dla osób z alergią na białka mleka.",
  "bicaps-lysine": "L-lizyna w formie chlorowodorku — aminokwas, którego organizm nie wytwarza sam.",
  "bliskosc-we-dwoje": "Zestaw 2 suplementów: female formula libido fem plus i libido men plus.",
  "cykl-miesiaczkowy": "Zestaw 2 suplementów: female formula pms relief i period support.",
  "female-formula-belly-bloat-relief": "Enzym alfa-galaktozydaza, prebiotyczny ekstrakt cytrusowy, imbir, mięta i rumianek. Bez inuliny i dodatkowego błonnika.",
  "female-formula-hormonal-balance": "Koenzym Q10, N-acetylocysteina, L-teanina, ekstrakt z szafranu, witaminy B6 i E oraz selen, chrom i cynk.",
  "female-formula-intimate-care": "Żywe kultury bakterii z kolostrum, inuliną i niacyną.",
  "female-formula-libido-fem-plus": "Ekstrakty roślinne: maca, niepokalanek, ashwagandha, muira puama, żeń-szeń i żurawina.",
  "female-formula-libido-men-plus": "Ekstrakty roślinne: buzdyganek naziemny, maca, żeń-szeń koreański, guarana i muira puama.",
  "female-formula-menopause-ease": "Ekstrakty z czerwonej koniczyny i niepokalanka, wapń, witamina D i folian 5-MTHF. Dla kobiet w okresie okołomenopauzalnym i menopauzie.",
  "female-formula-period-support": "Ekstrakt z krwawnika i PEA z laktoferyną, żelazem, witaminą B12 i folianem.",
  "female-formula-pms-relief": "Ekstrakty z niepokalanka, różeńca i imbiru z magnezem i witaminą B6.",
  "female-formula-post-pill-rebalance": "Witaminy z grupy B, C i E oraz magnez, cynk i selen. Dla kobiet stosujących antykoncepcję hormonalną lub po jej odstawieniu.",
  "female-formula-urinary-protect": "Ekstrakty roślinne: żurawina, jeżówka, dzika róża, hibiskus i imbir.",
  "hilki-b-complex": "Żelki dla dzieci od 4. roku życia z witaminami z grupy B. Bez dodatku cukru i słodzików, na bazie błonnika.",
  "hilki-d3": "Żelki dla dzieci od 4. roku życia z wegańską witaminą D3 (1000 IU w żelku). Bez dodatku cukru i słodzików, na bazie błonnika.",
  "hormony-i-komfort-brzucha": "Zestaw 2 suplementów: female formula belly bloat relief i hormonal balance.",
  "komfort-intymny-na-co-dzien": "Zestaw 2 suplementów: female formula urinary protect i intimate care.",
  "menopauza-i-komfort-intymny": "Zestaw 2 suplementów: female formula menopause ease i intimate care.",
  "olicaps-a": "Witamina A w kapsułkach olejowych. W ciąży i przy planowaniu ciąży tylko po konsultacji z lekarzem.",
  "olicaps-black-seed": "Olej z czarnuszki siewnej tłoczony na zimno, 1000 mg.",
  "olicaps-e": "Naturalna witamina E w postaci D-alfa-tokoferolu, 250 mg.",
  "olicaps-evening-primrose": "Olej z wiesiołka (źródło kwasu GLA) 1000 mg z witaminami A i E.",
  "powder-collagen-multi-czekolada": "Kolagen w proszku z 4 źródeł (m.in. OmniCol i Ovoderm), smak czekoladowy.",
  "zestaw-hilki-dla-dzieci": "Zestaw 2 suplementów dla dzieci od 4. roku życia: hilki D3 i hilki B complex.",
}

const db = new pg.Client({ connectionString: process.env.DATABASE_URL })
await db.connect()
const q = async (s, a) => (await db.query(s, a)).rows
const handles = Object.keys(OPISY)

if (process.argv.includes("--rollback")) {
  const del = await q(`delete from supplements s where formeds_handle = any($1)
    and not exists (select 1 from protocol_supplements x where x.supplement_id = s.id)
    and not exists (select 1 from patient_supplements x where x.supplement_id = s.id)
    and not exists (select 1 from program_template_supplements x where x.supplement_id = s.id) returning name`, [handles])
  console.log("usunięto", del.length)
} else {
  const files = readdirSync(DIR).filter((f) => f.endsWith(".json"))
  await db.query("begin")
  let n = 0
  for (const f of files) {
    const p = JSON.parse(readFileSync(DIR + f, "utf8"))
    if (!OPISY[p.handle]) throw new Error("brak opisu: " + p.handle)
    const img = p.images?.[0] ? "https:" + p.images[0].split("?")[0] : null
    const r = await q(`insert into supplements (formeds_handle, name, product_type, image_url, price, description, tags, is_active)
      select $1,$2,$3,$4,$5,$6,$7,$8 where not exists (select 1 from supplements where formeds_handle = $1::text) returning id`,
      [p.handle, p.title, p.type || null, img, p.price / 100, OPISY[p.handle], p.tags ?? [], p.available])
    n += r.length
    if (!p.available) console.log("niedostępny, dodany jako ukryty:", p.title)
  }
  await db.query("commit")
  console.log("dodano", n, "z", files.length)
}
await db.end()
