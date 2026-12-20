// Etap 3: ścieżki 3-fazowe (ostatnia = utrzymanie), nowa ścieżka „przepuklina”, szablony siłowni.
//   node --env-file=.env.local protocols-v2/apply3.mjs           → podgląd
//   node --env-file=.env.local protocols-v2/apply3.mjs --apply   → zapis (transakcja + kopia)
// Zmiany w miejscu: faza 1 bez zmian; faza 2 = dawne fazy 2–3 (2–3 przy 4 fazach); faza 3 = utrzymanie.
// Pacjenci w trakcie zachowują swoje programy (są kopią szablonu); zmieniają się szablony na przyszłość.
import { createRequire } from "module"
import fs from "fs"
import path from "path"
import { MAINTENANCE, MAINT_WEEKS, MAINT_FREQ, MAINT_TEXT, NEW_PATHS, GYM_TEMPLATES } from "./plan3.mjs"
import { GUIDES } from "./guides.mjs"

const require = createRequire(process.cwd() + "/package.json")
const pg = require("pg")
const APPLY = process.argv.includes("--apply")
const SKIP = /ACL/ // protokoły ACL zostają kryterialne (5/4 fazy) — standard wytycznych
const F2_CAP = 8
const log = []
const say = (...a) => { const s = a.join(" "); log.push(s); console.log(s) }

const dedupeLines = (...texts) => {
  const seen = new Set()
  const out = []
  for (const t of texts) for (const l of String(t ?? "").split("\n").map((x) => x.trim()).filter(Boolean)) if (!seen.has(l.toLowerCase())) { seen.add(l.toLowerCase()); out.push(l) }
  return out.join("\n")
}

async function main() {
  const c = new pg.Client({ connectionString: process.env.DATABASE_URL })
  await c.connect()
  const q = async (s, a) => (await c.query(s, a)).rows

  const exByName = new Map()
  for (const e of await q(`select id, name from exercises order by (practitioner_id is null) desc, (animated_gif_url is not null or video_url is not null) desc, created_at`))
    if (!exByName.has(e.name)) exByName.set(e.name, e.id)
  const exId = (n) => { const id = exByName.get(n); if (!id) throw new Error(`Brak ćwiczenia: ${n}`); return id }
  // walidacja nazw z góry
  for (const m of MAINTENANCE) m.items.forEach(exId)
  for (const p of NEW_PATHS) p.phases.forEach((f) => f.items.forEach((i) => exId(i.name)))
  for (const g of GYM_TEMPLATES) g.items.forEach((i) => exId(i.name))

  const backup = {
    phases: await q(`select * from protocol_phases`),
    protocols: await q(`select * from rehabilitation_protocols`),
    templates: await q(`select * from program_templates where id in (select template_id from protocol_phases where template_id is not null)`),
    items: await q(`select * from program_template_items where template_id in (select template_id from protocol_phases where template_id is not null)`),
    tplSurveys: await q(`select * from program_template_surveys where template_id in (select template_id from protocol_phases where template_id is not null)`),
    patientProtocolPointers: await q(`select id, current_phase_id from patient_protocols`),
  }
  const sharedTpl = new Set((await q(`select template_id from protocol_phases where template_id is not null group by 1 having count(*) > 1`)).map((r) => r.template_id))

  await c.query("begin")
  try {
    const protos = await q(`select id, name, body_part from rehabilitation_protocols order by name`)
    let restructured = 0
    for (const p of protos) {
      if (SKIP.test(p.name)) continue
      let phases = await q(`select * from protocol_phases where protocol_id = $1 order by "order", name`, [p.id])
      if (phases.length < 3) { if (phases.length) say(`= pomijam (${phases.length} fazy): ${p.name}`); continue }
      if (phases.length > 4) { say(`! pomijam (${phases.length} faz): ${p.name}`); continue }
      if (/^Faza 3 — Utrzymanie$/.test(phases[2].name)) { say(`= już przebudowany: ${p.name}`); continue }
      const maint = MAINTENANCE.find((m) => p.name.includes(m.match))
      if (!maint) { say(`! brak listy utrzymania: ${p.name}`); continue }

      // Porządek faz (np. „Faza 2/Faza 3” z takim samym order)
      phases.forEach((f, i) => (f.order = i + 1))
      for (const f of phases) await q(`update protocol_phases set "order" = $2 where id = $1`, [f.id, f.order])

      const [f1, f2, f3, f4] = phases
      const itemsOf = async (tpl) => (tpl ? await q(`select i.*, e.name ex_name from program_template_items i join exercises e on e.id = i.exercise_id where i.template_id = $1 order by i."order"`, [tpl]) : [])
      const f2Items = await itemsOf(f2.template_id)
      const f3Items = await itemsOf(f3.template_id)

      // ── Faza 2: dawna 2 + uzupełnienie z dawnej 3 (bez ćwiczeń z listy utrzymania), max 8 ──
      if (!f2.template_id) throw new Error(`Faza 2 bez szablonu: ${p.name}`)
      if (sharedTpl.has(f2.template_id) || sharedTpl.has(f3.template_id)) throw new Error(`Współdzielony szablon w ${p.name}`)
      const have = new Set(f2Items.map((i) => i.ex_name))
      let order = f2Items.length ? Math.max(...f2Items.map((i) => i.order)) + 1 : 0
      const added = []
      for (const i of f3Items) {
        if (have.size >= F2_CAP) break
        if (have.has(i.ex_name) || maint.items.includes(i.ex_name)) continue
        await q(
          `insert into program_template_items (template_id, exercise_id, "order", sets, reps, duration_seconds, rest_seconds, notes) values ($1,$2,$3,$4,$5,$6,$7,$8)`,
          [f2.template_id, i.exercise_id, order++, i.sets, i.reps, i.duration_seconds, i.rest_seconds, `Od drugiej połowy fazy (gdy pozostałe ćwiczenia są łatwe). ${i.notes ?? ""}`.trim()],
        )
        have.add(i.ex_name)
        added.push(i.ex_name)
      }
      const oldWeeks2 = f2.duration_weeks + f3.duration_weeks
      const rules2 = dedupeLines(
        (f2.rules ?? "").replace(/(przejścia|przejscia) do (Fazy|fazy) 3/g, "przejścia do drugiej części fazy"),
      ) + (f3.rules ? `\n\nDRUGA CZĘŚĆ FAZY:\n${f3.rules.replace(/(przejścia|przejscia) do (Fazy|fazy) 4/g, "przejścia do fazy utrzymania")}` : "")
      const f2Name = f2.name.replace(/\s*\(tyg\.[^)]*\)/u, "").trim()
      await q(`update protocol_phases set name = $5, duration_weeks = $2, goals = $3, rules = $4 where id = $1`, [f2.id, oldWeeks2, dedupeLines(f2.goals, f3.goals), rules2, f2Name])
      await q(`update program_templates set duration_weeks = $2 where id = $1`, [f2.template_id, oldWeeks2])

      // ── Faza 3: utrzymanie (szablon dawnej fazy 3 przerobiony w miejscu) ──
      const mTpl = f3.template_id
      await q(`delete from program_template_items where template_id = $1`, [mTpl])
      const srcItems = [...f3Items, ...(await itemsOf(f4?.template_id)), ...f2Items]
      for (const [j, name] of maint.items.entries()) {
        const src = srcItems.find((i) => i.ex_name === name)
        await q(
          `insert into program_template_items (template_id, exercise_id, "order", sets, reps, duration_seconds, rest_seconds, notes) values ($1,$2,$3,$4,$5,$6,$7,$8)`,
          [mTpl, exId(name), j, src?.sets ?? 3, src?.duration_seconds ? null : (src?.reps ?? 12), src?.duration_seconds ?? null, src?.rest_seconds ?? 60, src?.notes ?? null],
        )
      }
      const short = p.name.split(/ [—(]/)[0].trim()
      await q(`update program_templates set name = $2, duration_weeks = $3, sessions_per_week = $4, description = $5 where id = $1`, [mTpl, `${short} · ${MAINT_TEXT.name}`, MAINT_WEEKS, MAINT_FREQ(p.name), MAINT_TEXT.goals])
      await q(`update protocol_phases set name = $2, duration_weeks = $3, goals = $4, patient_intro = $5, rules = $6 where id = $1`, [f3.id, MAINT_TEXT.name, MAINT_WEEKS, MAINT_TEXT.goals, MAINT_TEXT.patient_intro, MAINT_TEXT.rules])

      // Kwestionariusz na koniec aktywnej terapii (koniec fazy 2) + po utrzymaniu (koniec fazy 3)
      const lastTpl = (f4 ?? f3).template_id
      const endSurveys = await q(`select survey_id from program_template_surveys where template_id = $1 and schedule = 'on_end'`, [lastTpl])
      for (const { survey_id } of endSurveys) {
        for (const t of [f2.template_id, mTpl]) {
          if ((await q(`select 1 from program_template_surveys where template_id = $1 and survey_id = $2 and schedule = 'on_end'`, [t, survey_id])).length) continue
          await q(`insert into program_template_surveys (template_id, survey_id, schedule, "order") values ($1,$2,'on_end',99)`, [t, survey_id])
        }
      }

      // ── Faza 4 (jeśli była): pacjentów przenieś na utrzymanie, fazę usuń ──
      if (f4) {
        const moved = await q(`update patient_protocols set current_phase_id = $2 where current_phase_id = $1 returning id`, [f4.id, f3.id])
        await q(`delete from protocol_phases where id = $1`, [f4.id])
        if (moved.length) say(`   przeniesiono ${moved.length} pacjentów z fazy 4 na utrzymanie`)
      }
      const total = f1.duration_weeks + oldWeeks2 + MAINT_WEEKS
      await q(`update rehabilitation_protocols set total_weeks = $2, updated_at = now() where id = $1`, [p.id, total])
      restructured++
      say(`• ${p.name}: F1 ${f1.duration_weeks} tyg · F2 ${oldWeeks2} tyg (${have.size} ćw.${added.length ? `, +${added.length} z dawnej F3` : ""}) · F3 utrzymanie ${MAINT_WEEKS} tyg, ${MAINT_FREQ(p.name)}×/tydz. (${maint.items.length} ćw.)${f4 ? " · usunięta F4" : ""}`)
    }

    // ── Nowa ścieżka: przepuklina ──
    const surveyId = new Map((await q(`select id, name from surveys`)).map((r) => [r.name, r.id]))
    const contentId = new Map((await q(`select id, name from educational_content`)).map((r) => [r.name, r.id]))
    for (const np of NEW_PATHS) {
      if ((await q(`select 1 from rehabilitation_protocols where name = $1`, [np.name])).length) { say(`= ścieżka istnieje: ${np.name}`); continue }
      const [proto] = await q(`insert into rehabilitation_protocols (practitioner_id, name, description, indication, total_weeks, body_part, is_public) values (null,$1,$2,$3,$4,$5,true) returning id`, [np.name, np.description, np.indication, np.total_weeks, np.body_part])
      const guide = GUIDES.find((g) => np.name.includes(g.match))
      for (const [i, ph] of np.phases.entries()) {
        const [tpl] = await q(`insert into program_templates (practitioner_id, name, description, body_part, duration_weeks, is_public, sessions_per_week) values (null,$1,$2,$3,$4,true,$5) returning id`, [`Przepuklina dysku · ${ph.name}`, ph.goals, np.body_part, ph.duration_weeks, ph.sessions_per_week])
        for (const [j, item] of ph.items.entries())
          await q(`insert into program_template_items (template_id, exercise_id, "order", sets, reps, duration_seconds, rest_seconds, notes) values ($1,$2,$3,$4,$5,$6,60,$7)`, [tpl.id, exId(item.name), j, item.sets ?? null, item.reps ?? null, item.duration_seconds ?? null, item.notes ?? null])
        const [phase] = await q(`insert into protocol_phases (protocol_id, "order", name, goals, duration_weeks, template_id, patient_intro, rules) values ($1,$2,$3,$4,$5,$6,$7,$8) returning id`, [proto.id, i + 1, ph.name, ph.goals, ph.duration_weeks, tpl.id, ph.patient_intro, ph.rules])
        const prom = surveyId.get(guide.prom)
        const surveys = i === 0 ? [[surveyId.get("Wywiad przed rozpoczęciem protokołu"), "on_start"], [prom, "on_start"]] : i === 1 ? [[prom, "on_end"]] : [[prom, "on_end"]]
        for (const [k, [sid, sch]] of surveys.entries()) {
          await q(`insert into program_template_surveys (template_id, survey_id, schedule, "order") values ($1,$2,$3,$4)`, [tpl.id, sid, sch, k])
          if (i === 0) await q(`insert into protocol_phase_content (phase_id, survey_id, "order") values ($1,$2,$3)`, [phase.id, sid, k])
        }
        if (i === 0) for (const [k, name] of guide.pdfs.entries()) {
          const cid = contentId.get(name)
          if (!cid) continue
          await q(`insert into program_template_content (template_id, content_id, "order") values ($1,$2,$3)`, [tpl.id, cid, k + 1])
          await q(`insert into protocol_phase_content (phase_id, content_id, "order") values ($1,$2,$3)`, [phase.id, cid, k + 1])
        }
      }
      say(`+ ścieżka: ${np.name} (3 fazy)`)
    }

    // ── Szablony siłowni (opcjonalne rozszerzenie) ──
    for (const g of GYM_TEMPLATES) {
      if ((await q(`select 1 from program_templates where name = $1`, [g.name])).length) { say(`= szablon istnieje: ${g.name}`); continue }
      const [tpl] = await q(`insert into program_templates (practitioner_id, name, description, body_part, duration_weeks, is_public, sessions_per_week) values (null,$1,$2,$3,8,true,2) returning id`, [g.name, g.description, g.body_part])
      for (const [j, item] of g.items.entries())
        await q(`insert into program_template_items (template_id, exercise_id, "order", sets, reps, duration_seconds, rest_seconds, notes) values ($1,$2,$3,$4,$5,$6,90,$7)`, [tpl.id, exId(item.name), j, item.sets ?? null, item.reps ?? null, item.duration_seconds ?? null, item.notes ?? null])
      say(`+ szablon: ${g.name}`)
    }

    say(`\nPrzebudowano ścieżek: ${restructured}`)
    if (APPLY) {
      await c.query("commit")
      const dir = path.resolve(process.cwd(), "../../docs/audyt")
      fs.writeFileSync(path.join(dir, "protocols-v3-backup.json"), JSON.stringify(backup))
      fs.writeFileSync(path.join(dir, "protocols-v3-log.txt"), log.join("\n"))
      say("ZAPISANO. Kopia: docs/audyt/protocols-v3-backup.json")
    } else {
      await c.query("rollback")
      say("(podgląd — nic nie zapisano; uruchom z --apply)")
    }
  } catch (e) {
    await c.query("rollback")
    throw e
  } finally {
    await c.end()
  }
}

main().catch((e) => { console.error("BŁĄD:", e.message); process.exit(1) })
