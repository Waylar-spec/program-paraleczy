// Przebudowa protokołów v2 — zapis do bazy.
//   node --env-file=.env.local protocols-v2/apply.mjs          → podgląd (nic nie zapisuje)
//   node --env-file=.env.local protocols-v2/apply.mjs --apply  → zapis (transakcja + kopia w docs/audyt)
// Zmienia tylko SZABLONY protokołów (przyszłe przypisania). Programy już przypisane pacjentom zostają bez zmian.
import { createRequire } from "module"
import fs from "fs"
import path from "path"
import { SURVEYS } from "./surveys.mjs"
import { GUIDES } from "./guides.mjs"
import { SWAPS, TEXT_REPLACEMENTS, ADDITIONS, FREQUENCY_DEFAULT, FREQUENCY_OVERRIDES, NEW_PROTOCOLS } from "./plan.mjs"
import { slugify } from "./build-guides.mjs"

const require = createRequire(process.cwd() + "/package.json")
const pg = require("pg")
const { createClient } = require("@supabase/supabase-js")
const APPLY = process.argv.includes("--apply")
const GUIDE_DIR = path.resolve(process.cwd(), "../../PDF/przewodniki-v2")
const log = []
const say = (...a) => { const s = a.join(" "); log.push(s); console.log(s) }

function frequencyFor(protocolName, order) {
  for (const o of FREQUENCY_OVERRIDES) {
    if (!protocolName.includes(o.protocol)) continue
    if ("all" in o) return o.all
    if (o.phases && order in o.phases) return o.phases[order]
  }
  return FREQUENCY_DEFAULT(order)
}

async function main() {
  const c = new pg.Client({ connectionString: process.env.DATABASE_URL })
  await c.connect()
  const q = async (s, a) => (await c.query(s, a)).rows

  // ── Ćwiczenia: nazwa → id (globalne mają pierwszeństwo, potem z mediami) ──
  const exRows = await q(`select id, name, practitioner_id, (animated_gif_url is not null or video_url is not null) media from exercises
    order by (practitioner_id is null) desc, (animated_gif_url is not null or video_url is not null) desc, created_at`)
  const exByName = new Map()
  for (const e of exRows) if (!exByName.has(e.name)) exByName.set(e.name, e)
  const exId = (name) => {
    const e = exByName.get(name)
    if (!e) throw new Error(`Brak ćwiczenia w bibliotece: ${name}`)
    return e.id
  }

  // ── Kopia zapasowa ──
  const backup = {
    protocols: await q(`select * from rehabilitation_protocols`),
    phases: await q(`select * from protocol_phases`),
    phaseContent: await q(`select * from protocol_phase_content`),
    templates: await q(`select * from program_templates where id in (select template_id from protocol_phases where template_id is not null)`),
    items: await q(`select * from program_template_items where template_id in (select template_id from protocol_phases where template_id is not null)`),
    tplSurveys: await q(`select * from program_template_surveys where template_id in (select template_id from protocol_phases where template_id is not null)`),
    tplContent: await q(`select * from program_template_content where template_id in (select template_id from protocol_phases where template_id is not null)`),
  }

  const owner = (await q(`select practitioner_id from rehabilitation_protocols where practitioner_id is not null group by 1 order by count(*) desc limit 1`))[0]?.practitioner_id ?? null

  // ── Upload przewodników (poza transakcją; idempotentny upsert) ──
  const manifest = JSON.parse(fs.readFileSync(path.join(GUIDE_DIR, "manifest.json"), "utf8"))
  const guideUrl = new Map()
  const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } })
  for (const m of manifest) {
    const key = `przewodniki/${m.slug}.pdf`
    const url = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/education/${key}`
    if (APPLY) {
      const { error } = await sb.storage.from("education").upload(key, fs.readFileSync(m.file), { contentType: "application/pdf", upsert: true })
      if (error) throw new Error(`Upload ${key}: ${error.message}`)
    }
    guideUrl.set(m.protocol, url)
  }
  say(`Przewodniki PDF: ${manifest.length}${APPLY ? " (wgrane do Storage /education/przewodniki/)" : " (do wgrania)"}`)

  await c.query("begin")
  try {
    // ── 1. Ankiety ──
    const surveyId = new Map()
    for (const r of await q(`select id, name from surveys`)) surveyId.set(r.name, r.id)
    for (const s of SURVEYS) {
      if (surveyId.has(s.name)) { surveyId.set(s.key, surveyId.get(s.name)); continue }
      const [row] = await q(`insert into surveys (practitioner_id, name, description, is_public) values (null, $1, $2, true) returning id`, [s.name, s.description])
      for (const [i, qq] of s.questions.entries()) {
        await q(
          `insert into survey_questions (survey_id, "order", question, type, options, min_label, max_label, min_value, max_value) values ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
          [row.id, i + 1, qq.question, qq.type, qq.options ? JSON.stringify(qq.options) : null, qq.min_label ?? null, qq.max_label ?? null, qq.min_value ?? null, qq.max_value ?? null],
        )
      }
      surveyId.set(s.name, row.id)
      surveyId.set(s.key, row.id)
      say(`+ ankieta: ${s.name} (${s.questions.length} pytań)`)
    }
    const sid = (k) => {
      const id = surveyId.get(k)
      if (!id) throw new Error(`Brak ankiety: ${k}`)
      return id
    }

    // ── 2. Nowe protokoły ACL ──
    for (const np of NEW_PROTOCOLS) {
      if ((await q(`select 1 from rehabilitation_protocols where name = $1`, [np.name])).length) { say(`= protokół już istnieje: ${np.name}`); continue }
      const [proto] = await q(
        `insert into rehabilitation_protocols (practitioner_id, name, description, indication, total_weeks, body_part, is_public) values (null,$1,$2,$3,$4,$5,true) returning id`,
        [np.name, np.description, np.indication, np.total_weeks, np.body_part],
      )
      for (const [i, ph] of np.phases.entries()) {
        const [tpl] = await q(
          `insert into program_templates (practitioner_id, name, description, body_part, duration_weeks, is_public, sessions_per_week) values (null,$1,$2,$3,$4,true,$5) returning id`,
          [`${np.name.split(" — ")[0]} · ${ph.name}`, ph.goals, np.body_part, ph.duration_weeks, ph.sessions_per_week],
        )
        for (const [j, item] of ph.items.entries()) {
          await q(
            `insert into program_template_items (template_id, exercise_id, "order", sets, reps, duration_seconds, rest_seconds, notes) values ($1,$2,$3,$4,$5,$6,$7,$8)`,
            [tpl.id, exId(item.name), j, item.sets ?? null, item.reps ?? null, item.duration_seconds ?? null, item.rest_seconds ?? 60, item.notes ?? null],
          )
        }
        await q(
          `insert into protocol_phases (protocol_id, "order", name, description, goals, duration_weeks, template_id, patient_intro, rules) values ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
          [proto.id, i + 1, ph.name, null, ph.goals, ph.duration_weeks, tpl.id, ph.patient_intro, ph.rules],
        )
      }
      say(`+ protokół: ${np.name} (${np.phases.length} faz, ${np.phases.reduce((a, p) => a + p.items.length, 0)} ćwiczeń)`)
    }

    // ── 3. Przebudowa wszystkich protokołów ──
    const protos = await q(`select id, name, body_part from rehabilitation_protocols order by name`)
    const contentByName = new Map((await q(`select id, name from educational_content`)).map((r) => [r.name, r.id]))
    const touchedTemplates = new Set()
    const stats = { swaps: 0, additions: 0, freq: 0, texts: 0, surveys: 0, content: 0 }

    for (const p of protos) {
      const phases = await q(`select id, "order", name, template_id, rules, goals, patient_intro from protocol_phases where protocol_id = $1 order by "order"`, [p.id])
      if (!phases.length) continue
      const guide = GUIDES.find((g) => p.name.includes(g.match))
      const lines = []

      for (const ph of phases) {
        // Teksty faz
        let changed = false
        const next = {}
        for (const f of ["rules", "goals", "patient_intro"]) {
          let v = ph[f]
          if (!v) continue
          for (const [re, rep] of TEXT_REPLACEMENTS) v = v.replace(re, rep)
          if (v !== ph[f]) { next[f] = v; changed = true }
        }
        if (changed) {
          await q(`update protocol_phases set rules = coalesce($2, rules), goals = coalesce($3, goals), patient_intro = coalesce($4, patient_intro) where id = $1`, [ph.id, next.rules ?? null, next.goals ?? null, next.patient_intro ?? null])
          stats.texts++
        }
        if (!ph.template_id) continue
        const tplFirstUse = !touchedTemplates.has(ph.template_id)
        touchedTemplates.add(ph.template_id)

        // Zamiany ćwiczeń
        const items = await q(`select i.id, i."order", e.name from program_template_items i join exercises e on e.id = i.exercise_id where i.template_id = $1 order by i."order"`, [ph.template_id])
        const names = items.map((i) => i.name)
        if (tplFirstUse) {
          for (const item of items) {
            const sw = SWAPS.find((s) => s.from === item.name)
            if (!sw) continue
            const to = sw.to(p, names)
            const notes = typeof sw.notes === "function" ? sw.notes(p) : sw.notes
            await q(`update program_template_items set exercise_id = $2, notes = coalesce($3, notes) where id = $1`, [item.id, exId(to), notes])
            if (to !== item.name) lines.push(`   F${ph.order}: ${item.name} → ${to}`)
            else lines.push(`   F${ph.order}: ${item.name} (nowa notatka: wersja domowa)`)
            stats.swaps++
          }
          // Dodatki
          const add = ADDITIONS.find((a) => p.name.includes(a.protocol) && a.phase === ph.order)
          if (add) {
            let order = items.length ? Math.max(...items.map((i) => i.order)) + 1 : 0
            for (const a of add.items) {
              if (names.includes(a.name)) continue
              await q(`insert into program_template_items (template_id, exercise_id, "order", sets, reps, duration_seconds, rest_seconds, notes) values ($1,$2,$3,$4,$5,$6,60,$7)`, [ph.template_id, exId(a.name), order++, a.sets, a.reps, a.duration_seconds ?? null, a.notes])
              lines.push(`   F${ph.order}: + ${a.name}`)
              stats.additions++
            }
          }
          // Częstotliwość (nowe protokoły mają ją już ustawioną)
          if (!NEW_PROTOCOLS.some((n) => n.name === p.name)) {
            await q(`update program_templates set sessions_per_week = $2 where id = $1`, [ph.template_id, frequencyFor(p.name, ph.order)])
            stats.freq++
          }
        }

        // Ankiety i materiały
        if (!guide) continue
        const isFirst = ph.order === phases[0].order
        const isLast = ph.order === phases[phases.length - 1].order
        const attachSurvey = async (surveyKey, schedule) => {
          const s = sid(surveyKey)
          const exists = await q(`select 1 from program_template_surveys where template_id = $1 and survey_id = $2 and schedule = $3`, [ph.template_id, s, schedule])
          if (exists.length) return
          const [{ n }] = await q(`select coalesce(max("order"), -1) + 1 n from program_template_surveys where template_id = $1`, [ph.template_id])
          await q(`insert into program_template_surveys (template_id, survey_id, schedule, "order") values ($1,$2,$3,$4)`, [ph.template_id, s, schedule, n])
          if (!(await q(`select 1 from protocol_phase_content where phase_id = $1 and survey_id = $2`, [ph.id, s])).length)
            await q(`insert into protocol_phase_content (phase_id, survey_id, "order") values ($1,$2,$3)`, [ph.id, s, n])
          stats.surveys++
        }
        const attachContent = async (contentId) => {
          if ((await q(`select 1 from program_template_content where template_id = $1 and content_id = $2`, [ph.template_id, contentId])).length) return
          const [{ n }] = await q(`select coalesce(max("order"), -1) + 1 n from program_template_content where template_id = $1`, [ph.template_id])
          await q(`insert into program_template_content (template_id, content_id, "order") values ($1,$2,$3)`, [ph.template_id, contentId, n])
          if (!(await q(`select 1 from protocol_phase_content where phase_id = $1 and content_id = $2`, [ph.id, contentId])).length)
            await q(`insert into protocol_phase_content (phase_id, content_id, "order") values ($1,$2,$3)`, [ph.id, contentId, n])
          stats.content++
        }
        if (isFirst) {
          await attachSurvey("wywiad", "on_start")
          if (guide.prom) await attachSurvey(guide.prom, "on_start")
          if (guide.extraProm) await attachSurvey(guide.extraProm, "on_start")
          // Przewodnik
          const gName = `Przewodnik — ${p.name}`
          let gid = contentByName.get(gName)
          if (!gid) {
            const url = guideUrl.get(p.name)
            if (url) {
              const [row] = await q(`insert into educational_content (practitioner_id, name, type, file_url, body_part) values (null,$1,'pdf',$2,$3) returning id`, [gName, url, p.body_part])
              gid = row.id
              contentByName.set(gName, gid)
            }
          }
          if (gid) await attachContent(gid)
          for (const pdf of guide.pdfs) {
            const id = contentByName.get(pdf)
            if (id) await attachContent(id)
            else say(`   ! brak PDF „${pdf}”`)
          }
        }
        if (isLast && guide.prom) await attachSurvey(guide.prom, "on_end")
        if (isLast && guide.extraProm) await attachSurvey(guide.extraProm, "on_end")
      }
      if (lines.length) { say(`• ${p.name}`); lines.forEach((l) => say(l)) }
      if (!guide) say(`   ! brak przewodnika/ankiet dla: ${p.name}`)
    }
    say(`\nPodsumowanie: zamiany ${stats.swaps}, dodane ćwiczenia ${stats.additions}, częstotliwość ${stats.freq} szablonów, teksty faz ${stats.texts}, ankiety podpięte ${stats.surveys}, materiały podpięte ${stats.content}`)

    if (APPLY) {
      await c.query("commit")
      const dir = path.resolve(process.cwd(), "../../docs/audyt")
      fs.mkdirSync(dir, { recursive: true })
      fs.writeFileSync(path.join(dir, "protocols-v2-backup.json"), JSON.stringify(backup))
      fs.writeFileSync(path.join(dir, "protocols-v2-log.txt"), log.join("\n"))
      say("ZAPISANO. Kopia: docs/audyt/protocols-v2-backup.json")
    } else {
      await c.query("rollback")
      say("\n(podgląd — nic nie zapisano; uruchom z --apply)")
    }
  } catch (e) {
    await c.query("rollback")
    throw e
  } finally {
    await c.end()
  }
  void owner
}

main().catch((e) => { console.error("BŁĄD:", e.message); process.exit(1) })
