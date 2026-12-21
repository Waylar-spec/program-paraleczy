// Poprawki protokołów wg przeglądu docs/audyt/protokoly-przeglad.md (części A i B), 2026-12-21.
// Zmienia szablony faz (nowe przypisania), zasady faz, wskazania protokołów i ćwiczenie PRICE → PEACE & LOVE.
// Programów już przypisanych pacjentom nie rusza.
// Uruchamiaj z apps/web:  node --env-file=.env.local protokoly-poprawki.mjs [--apply | --rollback]
import fs from "fs"
import { createClient } from "@supabase/supabase-js"

const BACKUP = "../../docs/audyt/protokoly-poprawki-backup.json"
const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } })
const mode = process.argv.includes("--apply") ? "apply" : process.argv.includes("--rollback") ? "rollback" : "dry"
const ok = (r, w) => { if (r.error) throw new Error(`${w}: ${r.error.message}`); return r }

if (mode === "rollback") {
  const b = JSON.parse(fs.readFileSync(BACKUP, "utf8"))
  for (const t of b.templateIds) ok(await sb.from("program_template_items").delete().eq("template_id", t), "czyszczenie")
  for (let i = 0; i < b.items.length; i += 200) ok(await sb.from("program_template_items").insert(b.items.slice(i, i + 200)), "przywrócenie pozycji")
  for (const p of b.phases) ok(await sb.from("protocol_phases").update({ rules: p.rules }).eq("id", p.id), "zasady")
  for (const p of b.protocols) ok(await sb.from("rehabilitation_protocols").update({ indication: p.indication }).eq("id", p.id), "wskazanie")
  for (const e of b.exercises) { const { id, created_at, ...rest } = e; ok(await sb.from("exercises").update(rest).eq("id", id), "ćwiczenie") }
  console.log("↩︎ przywrócono"); process.exit(0)
}

// ---------- dane ----------
const all = async (t, sel) => { let out = [], f = 0; for (;;) { const { data } = ok(await sb.from(t).select(sel).range(f, f + 999), t); out = out.concat(data); if (data.length < 1000) break; f += 1000 } return out }
const protos = await all("rehabilitation_protocols", "id,name,indication")
const phases = await all("protocol_phases", "id,protocol_id,order,template_id,rules")
const exs = await all("exercises", "id,name")
const exId = name => { const m = exs.filter(e => e.name === name); if (m.length !== 1) throw new Error(`ćwiczenie „${name}”: ${m.length}`); return m[0].id }
const exName = new Map(exs.map(e => [e.id, e.name]))
const proto = name => { const p = protos.find(p => p.name === name); if (!p) throw new Error(`protokół „${name}”`); return p }
const phase = (pname, order) => { const f = phases.find(f => f.protocol_id === proto(pname).id && f.order === order); if (!f) throw new Error(`${pname} F${order}`); return f }

// stan roboczy szablonów: templateId → [{...item}] (nowe bez id)
const work = new Map()
const tplOf = (p, f) => { const t = phase(p, f).template_id; if (!work.has(t)) work.set(t, null); return t }
const loaded = {}
for (const f of phases) if (f.template_id) loaded[f.template_id] = null
const load = async t => { if (work.get(t)) return work.get(t); const { data } = ok(await sb.from("program_template_items").select("*").eq("template_id", t), "pozycje"); data.sort((a, b) => a.order - b.order); work.set(t, data); return data }
const log = []
const find = (list, name, where) => { const m = list.filter(i => exName.get(i.exercise_id) === name); if (m.length < 1) throw new Error(`${where}: brak „${name}”`); return m }

async function dose(p, f, name, set) { const l = await load(tplOf(p, f)); for (const it of find(l, name, `${p} F${f}`)) Object.assign(it, set, { _ch: true }); log.push(`A dawka  ${p} F${f}: ${name} → ${fmt(set)}`) }
async function note(p, f, name, text) { const l = await load(tplOf(p, f)); for (const it of find(l, name, `${p} F${f}`)) Object.assign(it, { notes: text, _ch: true }); log.push(`B notka  ${p} F${f}: ${name}`) }
async function replace(p, f, oldName, newName, set) { const l = await load(tplOf(p, f)); const it = find(l, oldName, `${p} F${f}`)[0]; Object.assign(it, { exercise_id: exId(newName), notes: null, ...set, _ch: true }); log.push(`B zamiana ${p} F${f}: ${oldName} → ${newName} ${fmt(set)}`) }
async function remove(p, f, name) { const l = await load(tplOf(p, f)); const it = find(l, name, `${p} F${f}`)[0]; l.splice(l.indexOf(it), 1); log.push(`B usuń   ${p} F${f}: ${name}`) }
async function add(p, f, name, set) { const t = tplOf(p, f); const l = await load(t); if (l.some(i => exName.get(i.exercise_id) === name)) throw new Error(`${p} F${f}: „${name}” już jest`); l.push({ template_id: t, exercise_id: exId(name), order: 999, rest_seconds: 30, notes: null, ...set }); log.push(`B dodaj  ${p} F${f}: ${name} ${fmt(set)}`) }
const fmt = s => [s.sets && `${s.sets}×`, s.reps ?? (s.duration_seconds ? s.duration_seconds + "s" : ""), s.notes ? " +notka" : ""].filter(Boolean).join("")
const D = (sets, reps, duration_seconds = null) => ({ sets, reps, duration_seconds })
const T = (sets, duration_seconds) => ({ sets, reps: null, duration_seconds })

const BIEG = "Marsz-trucht: tydz. 1 marsz 20 min → tydz. 2 marsz i trucht na zmianę → tydz. 3 trucht 20 min → dalej +10% czasu na tydzień. Ból max 3/10 i następnego dnia nie gorzej."
const KOKS = "Koksartroza (Choroba Zwyrodnieniowa Biodra)", GON = "Gonartroza (Choroba Zwyrodnieniowa Kolana)", GTPS = "Tendinopatia Pośladkowa (GTPS)"
const PFP = "Ból Przedni Kolana (PFP / Chondromalacja Rzepki)", FAI = "Ból Przedni Biodra (FAI / Tendinopatia Przywodzicieli)", FASC = "Fasciitis Plantaris (Zapalenie Rozcięgna Podeszwowego)"
const LAK = "Łąkotka (Leczenie Zachowawcze / Post-op Meniscektomia)", ACH = "Tendinopatia Achillesa", ACLZ = "ACL — Leczenie Zachowawcze (Bez Operacji)", ACLR = "Po Rekonstrukcji ACL — Protokół Kryterialny"
const KOST = "Niestabilność Stawu Skokowego Po Skręceniu", PRZ = "Przepuklina Dysku Lędźwiowego (Z Rwą Lub Bez)", NLBP = "Nieswoiste Bóle Kręgosłupa Lędźwiowego (NLBP)", RWA = "Rwa Kulszowa / Radikulopatia Lędźwiowa"
const TEP = "Endoproteza Biodra (TEP) — Dostęp Tylny", TKA = "Endoproteza Kolana (TKA)", DSZ = "Dolny Skrzyżowany Zespół (Hiperlordoza + Przodopochylenie Miednicy)", SKOL = "Skolioza — Stabilizacja i Korekcja"
const RADS = "Radikulopatia Szyjna", IMP = "Impingement + Tendinopatia Stożka Rotatorów", PLD = "Płaskostopie Dziecięce (6-12 lat)", EPB = "Epikondyloza Boczna (Łokieć Tenisisty)", EPP = "Epikondyloza Przyśrodkowa (Łokieć Golfisty)"
const CIES = "Cieśnia Nadgarstka (Zespół Kanału Nadgarstka)", NB = "Niestabilność Barku / Po Zwichnięciu", ZB = "Zamrożony Bark (Adhesive Capsulitis)", RZ = "Tendinopatia Rzepki (Kolano Skoczka)", KD = "Koślawe Kolana — Dziecko (7–14 lat)"

// ---------- A. dawki ----------
await dose(KOKS, 1, "Spacer", T(1, 1200)); await dose(KOKS, 1, "Ćwiczenia aerobowe", T(1, 900))
await dose(KOKS, 2, "Ćwiczenia aerobowe", T(1, 1800)); await dose(KOKS, 3, "Spacer", T(1, 1800))
await dose(GON, 1, "Izometryczny wyprost kolana 20°", { ...D(3, 10), notes: "Każde napięcie przytrzymaj 5 s." })
await dose(GON, 3, "Ćwiczenia aerobowe", T(1, 1800))
await dose(GTPS, 1, "Korekta pozycji w staniu", T(1, 60)); await dose(GTPS, 2, "Pallof Press z gumą", D(3, 10))
for (const [p, f] of [[PFP, 2], [FAI, 2], [FASC, 2], [LAK, 3], [ACH, 3], [ACLZ, 3], [ACLR, 4]]) {
  const l = await load(tplOf(p, f)); const it = find(l, "Stopniowy powrót do biegania", `${p} F${f}`)[0]
  Object.assign(it, T(1, 1200), { notes: it.notes || BIEG, _ch: true }); log.push(`A dawka  ${p} F${f}: Stopniowy powrót do biegania → 1×1200s`)
}
await dose(KOST, 1, "Krążenia kostki – CARS", D(2, 10))
await dose(PRZ, 1, "Spacer", T(1, 1200)); await dose(PRZ, 3, "Spacer/Aktywność aerobowa", T(1, 1800))
await dose(NLBP, 1, "90/90 Pozycja odciążająca", T(2, 180)); await dose(RWA, 1, "90/90 Pozycja odciążająca", T(2, 180))
await dose(TEP, 3, "Chair Stand (sit-to-stand)", D(3, 10)); await dose(DSZ, 3, "Rozciąganie zginaczy biodra (Hip Flexor Stretch)", T(3, 45))
await dose(SKOL, 1, "Auto-elongacja w staniu", T(3, 10)); await dose(SKOL, 1, "Auto-elongacja w siedzeniu", T(3, 10))

// ---------- B. zmiany kliniczne ----------
await add(RADS, 1, "ULNT1 Slider (nerw pośrodkowy)", { ...D(2, 10), notes: "Łagodnie, bez wywoływania mrowienia. Jeśli objawy w ręce narastają — przerwij." })
await add(RADS, 1, "Retrakcje łopatki z gumą", D(3, 12))
await replace(RADS, 2, "Mostek (Glute Bridge)", "Wiosłowanie z gumą (Rowing)", D(3, 12))
await replace(IMP, 1, "Wahadło Codmana (Codman Pendulum)", "ER izometryczna przy ścianie (0°)", { ...T(5, 30), notes: "Napnij 30–50% siły, bez bólu. Izometria zmniejsza ból i od razu ładuje stożek." })
await add(PLD, 2, "Short Foot Exercise", D(3, 10)); await add(PLD, 2, "Rozstawianie palców przez obrót stopy", D(3, 10))
await replace(PFP, 1, "Rolowanie czworogłowego", "Przysiad izometryczny przy ścianie", { ...T(5, 30), notes: "Kąt w kolanach taki, żeby ból był max 3/10. Izometria zmniejsza ból rzepki." })
await add(KOST, 1, "Weight shifts — przenoszenie ciężaru", D(3, 10))
await add(KOST, 1, "Single leg Balance", { ...T(3, 30), notes: "Od 2. tygodnia, gdy chodzisz bez bólu." })
await note(KOST, 2, "Bieg z zmianami kierunku", "Od drugiej połowy fazy, gdy balans na jednej nodze i wspięcia są bez bólu.")
await remove(ACH, 1, "Rozciąganie brzuchatego o ścianę"); await remove(ACH, 1, "Rozciąganie płaszczkowatego")
await note(ACH, 1, "Wspięcie na palce — jednonóż (Single-Leg Calf Raise)", "Izometria: zatrzymaj się w połowie wspięcia na 45 s. Na początku na obu nogach, potem na jednej. Ból max 3/10.")
await add(ACH, 1, "Calf Raise dwunożny", { ...D(3, 15), notes: "Wolno: 3 s w górę, 3 s w dół. Ból max 3/10." })
await add(ACH, 1, "Krążenia kostki – CARS", D(2, 10))
await add(ACH, 1, "Single leg Balance", T(3, 30))
await remove(ACH, 2, "Heel slides z calf raise")
await note(ACH, 2, "Ekscentryczne opuszczanie pięty — kolano proste (gastrocnemius)", "Protokół Alfredsona: 3×15 z prostym kolanem + 3×15 z lekko ugiętym kolanem (mięsień płaszczkowaty), 2× dziennie. Wchodzisz na palce obiema nogami, opuszczasz na jednej przez 3 s.")
await add(ACH, 2, "Wspięcie na palce — jednonóż (Single-Leg Calf Raise)", D(3, 15))
await add(ACH, 2, "Single leg Balance", T(3, 30))
await replace(FASC, 2, "Marble Pickup — zbieranie kulek palcami stopy", "Calf Raise dwunożny", { ...D(3, 12), notes: "Protokół Rathleffa: zwinięty ręcznik pod palcami. 3 s w górę, 2 s pauza, 3 s w dół. Co drugi dzień, z czasem z plecakiem." })
await add(EPB, 1, "Ściskanie piłki", { ...D(3, 10), notes: "Ściśnij i przytrzymaj 5 s, bez bólu." }); await add(EPB, 1, "Retrakcje łopatki z gumą", D(3, 12))
await add(EPB, 2, "Eccentric Wrist Extension (Tyler Twist)", D(3, 15)); await add(EPB, 2, "Rotacje z łokciem przy tułowiu", D(3, 15))
await add(EPP, 1, "Ściskanie piłki", { ...D(3, 10), notes: "Ściśnij i przytrzymaj 5 s, bez bólu." }); await add(EPP, 1, "Retrakcje łopatki z gumą", D(3, 12))
await add(EPP, 2, "Wiosłowanie z gumą (Rowing)", D(3, 12)); await add(EPP, 2, "Oporowana supinacja przedramienia", D(3, 12))
await add(CIES, 1, "Opozycja kciuka", { ...D(2, 10), notes: "Lekko, bez oporu." })
await replace(NB, 1, "Ściskanie piłki", "Ustawienie łopatki — shrug + retraction", D(3, 10))
await replace(NB, 1, "Rotacje nadgarstka", "Rozsuwanie łopatek przy ścianie", D(3, 10))
await add(ZB, 1, "Ślizgi łokciem po ścianie", { ...D(3, 10), notes: "Małym zakresem, bez bólu." })
await add(TKA, 1, "Heel prop", { ...T(3, 300), notes: "Pięta na zwiniętym ręczniku, kolano wolne w powietrzu. Pełny wyprost to priorytet." })
await remove(TEP, 1, "Odwodzenie z rotacją w leżeniu bokiem")
await add(TEP, 2, "Odwodzenie z rotacją w leżeniu bokiem", { ...D(3, 10), notes: "Dopiero po zgodzie operatora. Poduszka między kolanami, bez skręcania nogi do środka." })
await replace(GON, 1, "Wahadło nogi", "Quad Set (izometria czworogłowego)", D(3, 10))
await replace(RZ, 1, "Rozciąganie dwugłowych uda z gumą", "Wyprost kolana w staniu z gumą", D(3, 15))
await replace(RZ, 1, "Rolowanie czworogłowego", "Mostek (Glute Bridge)", D(3, 12))
await add(RZ, 2, "Przysiad przedni", { ...D(3, 8), notes: "Ciężki wolny opór: 3 s w dół, 3 s w górę, z plecakiem lub ciężarem. Ból max 3/10." })
await add(RZ, 2, "Step Down (eccentric)", D(3, 10))
await replace(KD, 1, "Frog Jump (Skoki żaby)", "Single leg Balance", T(3, 20))

// zasady fazy
const ruleAdds = [[RWA, 1, "• Jeśli wyprost (Up dog, wyprost odcinka lędźwiowego) nasila ból w nodze — przerwij te ćwiczenia i daj znać fizjoterapeucie"]]
const phaseUpd = []
for (const [p, f, line] of ruleAdds) {
  const ph = phase(p, f); if (ph.rules.includes(line)) continue
  const parts = ph.rules.split("\n\n"); parts[0] += "\n" + line
  phaseUpd.push({ id: ph.id, rules: parts.join("\n\n") }); log.push(`B zasady ${p} F${f}`)
}

// wskazania
const IND = {
  "Impingement + Tendinopatia Stożka Rotatorów": "Ból barku przy unoszeniu ręki (bolesny łuk), tendinopatia stożka rotatorów, zapalenie kaletki podbarkowej. Nie dla pełnościennego zerwania stożka ani ostrego urazu z utratą siły — wtedy najpierw diagnostyka.",
  "Niestabilność Barku / Po Zwichnięciu": "Stan po pierwszym lub nawracającym zwichnięciu barku leczonym zachowawczo, niestabilność wielokierunkowa. Po stabilizacji operacyjnej — tylko według zaleceń operatora.",
  "Zamrożony Bark (Adhesive Capsulitis)": "Zarostowe zapalenie torebki stawowej barku: narastająca sztywność we wszystkich kierunkach, szczególnie rotacji zewnętrznej, ból nocny. Nie dla sztywności po złamaniu bez zgody lekarza.",
  "Skolioza — Stabilizacja i Korekcja": "Skolioza idiopatyczna u młodzieży i dorosłych (ok. 10–40° Cobba), jako uzupełnienie terapii metodą Schrotha. Krzywizny szybko postępujące lub >40° — konsultacja ortopedyczna.",
  "Gonartroza (Choroba Zwyrodnieniowa Kolana)": "Choroba zwyrodnieniowa kolana: ból przy obciążaniu, sztywność poranna do 30 min, trudność na schodach. Nie w ostrym wysięku ani przy podejrzeniu infekcji stawu.",
  "Łąkotka (Leczenie Zachowawcze / Post-op Meniscektomia)": "Zwyrodnieniowe lub niewielkie uszkodzenie łąkotki leczone zachowawczo, stan po częściowej meniscektomii. Po szyciu łąkotki — inny protokół (ograniczenia zgięcia i obciążenia).",
  "Tendinopatia Rzepki (Kolano Skoczka)": "Ból dolnego bieguna rzepki przy skokach, przysiadach i schodach u osób aktywnych. Nie dla zerwania więzadła rzepki ani bólu przedniego kolana bez związku ze ścięgnem (patrz protokół PFP).",
  "Rwa Kulszowa / Radikulopatia Lędźwiowa": "Ból promieniujący do nogi poniżej kolana, mrowienie lub drętwienie na przebiegu korzenia L4–S1. Pilnie do lekarza: zaburzenia zwieraczy, drętwienie krocza, postępujące osłabienie stopy.",
  "Cervicogenny Ból Głowy (CGH)": "Jednostronny ból głowy zaczynający się w karku, nasilany ruchem szyi lub długą pozycją. Nie dla migreny, nowego, nagłego lub bardzo silnego bólu głowy — wtedy diagnostyka lekarska.",
  "Nieswoiste Bóle Szyi (NLBP Szyi)": "Ból karku bez objawów neurologicznych, często związany z pracą siedzącą i stresem, z ograniczeniem ruchu szyi. Przy objawach w ręce — protokół radikulopatii szyjnej.",
  "Radikulopatia Szyjna": "Ból szyi promieniujący do ręki, mrowienie lub drętwienie na przebiegu korzenia C5–C8. Pilnie do lekarza: postępujące osłabienie ręki, zaburzenia chodu lub równowagi.",
  "Epikondyloza Boczna (Łokieć Tenisisty)": "Ból bocznej strony łokcia przy chwytaniu i prostowaniu nadgarstka (tendinopatia prostowników). Nie przy drętwieniu ręki — wtedy wykluczyć ucisk nerwu promieniowego lub szyję.",
  "Epikondyloza Przyśrodkowa (Łokieć Golfisty)": "Ból przyśrodkowej strony łokcia przy chwytaniu i zginaniu nadgarstka (tendinopatia zginaczy). Przy mrowieniu 4. i 5. palca — wykluczyć nerw łokciowy.",
  "Fasciitis Plantaris (Zapalenie Rozcięgna Podeszwowego)": "Ból pięty przy pierwszych krokach rano i po dłuższym siedzeniu, bolesny przyczep rozcięgna podeszwowego. Nie przy obrzęku i bólu nocnym pięty — wtedy wykluczyć złamanie zmęczeniowe.",
  "Niestabilność Stawu Skokowego Po Skręceniu": "Skręcenie stawu skokowego (stopień I–II) i nawracające skręcenia z uczuciem uciekania kostki. Przy braku możliwości obciążenia nogi po urazie — najpierw RTG (kryteria ottawskie).",
  "Płaskostopie Dziecięce (6-12 lat)": "Elastyczne płaskostopie u dzieci 6–12 lat (łuk pojawia się przy staniu na palcach), zwłaszcza z bólem lub szybkim męczeniem się nóg. Sztywne płaskostopie — konsultacja ortopedyczna.",
  "Płaskostopie Nabyte (Dorosły)": "Obniżenie łuku stopy u dorosłych, dysfunkcja mięśnia piszczelowego tylnego w stadium I–II, ból przyśrodkowej strony stopy i kostki. Postępująca, sztywna deformacja — konsultacja ortopedyczna.",
  "Tendinopatia Achillesa": "Ból ścięgna Achillesa (środkowa część lub przyczep) przy chodzeniu, bieganiu i skokach, sztywność poranna. Nagły trzask z utratą siły — podejrzenie zerwania, pilnie do lekarza.",
}
const protoUpd = []
for (const [n, ind] of Object.entries(IND)) { const p = proto(n); if (p.indication) continue; protoUpd.push({ id: p.id, indication: ind }); log.push(`A wskazanie ${n}`) }

// PRICE → PEACE & LOVE
const priceId = exId("Protokół PRICE — pierwsza pomoc po urazie stawu skokowego")
const peace = {
  name: "PEACE & LOVE — postępowanie po skręceniu stawu skokowego",
  description: [
    "Aktualne zalecenia po świeżym urazie tkanek miękkich (zastępują dawne PRICE).",
    "PIERWSZE DNI — PEACE",
    "• P — Protect: odciąż nogę przez 1–3 dni, unikaj ruchów, które mocno bolą",
    "• E — Elevate: unoś nogę powyżej serca, kiedy możesz",
    "• A — Avoid anti-inflammatories: unikaj leków przeciwzapalnych i długiego chłodzenia — stan zapalny jest częścią gojenia",
    "• C — Compress: opaska elastyczna lub taping zmniejsza obrzęk",
    "• E — Educate: aktywne leczenie i stopniowe obciążanie działa lepiej niż bierne zabiegi",
    "KOLEJNE DNI — LOVE",
    "• L — Load: zacznij obciążać nogę, gdy ból pozwala — ból max 3/10",
    "• O — Optimism: nastawienie ma znaczenie, większość skręceń dobrze się goi",
    "• V — Vascularisation: ruch bez bólu — rower, spacer — poprawia ukrwienie",
    "• E — Exercise: ćwiczenia ruchomości, siły i równowagi z tego programu",
    "Pilnie do lekarza: nie możesz zrobić 4 kroków po urazie, ból przy ucisku kostek lub podstawy V kości śródstopia.",
  ].join("\n"),
}
await dose(KOST, 1, "Protokół PRICE — pierwsza pomoc po urazie stawu skokowego", T(1, 120))

// kolejność 1..n w każdym ruszanym szablonie
const touched = [...work.entries()].filter(([, l]) => l)
const dupOrderTpls = ["Koksartroza (Choroba Zwyrodnieniowa Biodra)", GON, SKOL, PFP]
for (const p of dupOrderTpls) for (const f of [1, 2, 3]) await load(phase(p, f).template_id)
for (const [, l] of work) if (l) l.forEach((it, i) => { if (it.order !== i + 1) { it.order = i + 1; it._ch = true } })

console.log(log.join("\n"))
console.log(`\nszablonów: ${[...work.values()].filter(Boolean).length}, wskazań: ${protoUpd.length}, zasad: ${phaseUpd.length}`)
if (mode === "dry") process.exit(0)
if (fs.existsSync(BACKUP)) throw new Error("kopia już istnieje")

// kopia
const templateIds = [...work.entries()].filter(([, l]) => l).map(([t]) => t)
let bItems = []; for (const t of templateIds) bItems = bItems.concat(ok(await sb.from("program_template_items").select("*").eq("template_id", t), "kopia").data)
const bExercise = ok(await sb.from("exercises").select("*").eq("id", priceId), "kopia ćw.").data
fs.writeFileSync(BACKUP, JSON.stringify({
  templateIds, items: bItems,
  phases: phaseUpd.map(u => ({ id: u.id, rules: phases.find(p => p.id === u.id).rules })),
  protocols: protoUpd.map(u => ({ id: u.id, indication: null })),
  exercises: bExercise,
}, null, 1))

// zapis
for (const t of templateIds) {
  const l = work.get(t); const keep = new Set(l.filter(i => i.id).map(i => i.id))
  for (const old of bItems.filter(i => i.template_id === t && !keep.has(i.id))) ok(await sb.from("program_template_items").delete().eq("id", old.id), "usuń")
  for (const it of l.filter(i => i.id && i._ch)) { const { id, _ch, ...rest } = it; ok(await sb.from("program_template_items").update(rest).eq("id", id), "zmień") }
  const fresh = l.filter(i => !i.id).map(({ _ch, ...r }) => r); if (fresh.length) ok(await sb.from("program_template_items").insert(fresh), "dodaj")
}
for (const u of phaseUpd) ok(await sb.from("protocol_phases").update({ rules: u.rules }).eq("id", u.id), "zasady")
for (const u of protoUpd) ok(await sb.from("rehabilitation_protocols").update({ indication: u.indication }).eq("id", u.id), "wskazanie")
ok(await sb.from("exercises").update(peace).eq("id", priceId), "PEACE & LOVE")
console.log("✓ zastosowano, kopia:", BACKUP)
