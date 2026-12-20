// Podmiana Physitrack → własne nagrania w szablonach i ścieżkach (plan: docs/media-r2/podmiana_plan.py).
// Uruchamiać PO `migrate-media.mjs apply` (ta podmienia media 21 ćwiczeń i publikuje 171 nowych).
//
//   node --env-file=.env.local podmiana.mjs plan       # tylko podgląd, nic nie zmienia
//   node --env-file=.env.local podmiana.mjs apply      # kopia zapasowa → zmiany w jednej transakcji
//   node --env-file=.env.local podmiana.mjs rollback   # przywraca szablony i opisy z kopii
//
// Programy pacjentów (patient_program_items) NIE są ruszane.
import pg from "pg"
import { readFileSync, writeFileSync, existsSync, renameSync } from "fs"
import { fileURLToPath } from "url"

const plan = JSON.parse(readFileSync(new URL("./media-migration/podmiana.json", import.meta.url)))
const migr = JSON.parse(readFileSync(new URL("./media-migration/migracja.json", import.meta.url)))
const opisy = JSON.parse(readFileSync(new URL("./media-migration/opisy.json", import.meta.url)))
const BACKUP = fileURLToPath(new URL("../../docs/audyt/podmiana-backup.json", import.meta.url))
const CDN = "https://cdn.fizjofy.pl"
const cmd = process.argv[2] ?? "plan"

const db = new pg.Client({ connectionString: process.env.DATABASE_URL })
await db.connect()

const exercises = (await db.query(`select id::text, name, migration_status, source_slug, default_sets, default_reps,
  default_duration_seconds, default_rest_seconds from exercises`)).rows
const templates = (await db.query(`select id::text, name from program_templates`)).rows
const byId = new Map(exercises.map((e) => [e.id, e]))
const tplById = new Map(templates.map((t) => [t.id, t]))

function one(list, prefix, what) {
  const hit = list.filter((x) => x.id.startsWith(prefix))
  if (hit.length !== 1) throw new Error(`${what} ${prefix}: ${hit.length} dopasowań`)
  return hit[0].id
}
const ex = (p) => one(exercises, p, "ćwiczenie")
const tp = (p) => one(templates, p, "szablon")

// ── rozwiązanie planu na pełne id ────────────────────────────────────────────
const swapExtra = Object.entries(plan.swap_extra).map(([p, slug]) => ({ id: ex(p), slug }))
const except = new Map(Object.entries(plan.repoint_except ?? {}).map(([x, tpls]) => [ex(x), new Set(tpls.map(tp))]))
const repoint = Object.entries(plan.repoint).map(([x, y]) => ({ from: ex(x), to: ex(y) }))
const repointIn = plan.repoint_in.flatMap(([tpls, x, y]) => tpls.map((t) => ({ tpl: tp(t), from: ex(x), to: ex(y) })))
const adds = Object.entries(plan.add).flatMap(([t, list]) => list.map((e) => ({ tpl: tp(t), ex: ex(e) })))
const swapSlugs = new Set([...migr.replace.map((r) => r.slug), ...swapExtra.map((s) => s.slug)])

const items = (await db.query(`select id::text, template_id::text, exercise_id::text, "order", sets, reps,
  duration_seconds, rest_seconds, side, notes from program_template_items`)).rows

// Symulacja na kopii — ten sam algorytm co apply, żeby podgląd = to, co się stanie
function simulate() {
  const cur = items.map((i) => ({ ...i }))
  const ops = []
  const has = (tpl, e) => cur.some((i) => i.template_id === tpl && i.exercise_id === e)
  const swapItem = (i, to, why) => {
    if (has(i.template_id, to)) { ops.push({ op: "delete", item: i.id, tpl: i.template_id, from: i.exercise_id, to, why: why + " (już jest w szablonie)" }); cur.splice(cur.indexOf(i), 1) }
    else { ops.push({ op: "repoint", item: i.id, tpl: i.template_id, from: i.exercise_id, to, why }); i.exercise_id = to }
  }
  for (const r of repointIn) for (const i of cur.filter((i) => i.template_id === r.tpl && i.exercise_id === r.from)) swapItem(i, r.to, "wersja zgięciowa")
  for (const r of repoint) for (const i of cur.filter((i) => i.exercise_id === r.from && !except.get(r.from)?.has(i.template_id))) swapItem(i, r.to, "odpowiednik")
  for (const a of adds) {
    if (has(a.tpl, a.ex)) continue
    const order = Math.max(-1, ...cur.filter((i) => i.template_id === a.tpl).map((i) => i.order ?? 0)) + 1
    const e = byId.get(a.ex)
    const row = { id: null, template_id: a.tpl, exercise_id: a.ex, order, sets: e.default_sets, reps: e.default_reps,
      duration_seconds: e.default_duration_seconds, rest_seconds: e.default_rest_seconds, side: null, notes: null }
    cur.push(row)
    ops.push({ op: "add", tpl: a.tpl, to: a.ex, order, row })
  }
  return ops
}

const name = (id) => byId.get(id)?.name ?? id
const tname = (id) => tplById.get(id)?.name ?? id

async function report() {
  const ops = simulate()
  const touched = new Set(ops.map((o) => o.tpl))
  console.log(`SWAP extra: ${swapExtra.map((s) => `${name(s.id)} → ${s.slug}`).join(", ")}`)
  console.log(`opisy z kart Fizjofy: ${swapSlugs.size} pętli`)
  console.log(`podmiany pozycji: ${ops.filter((o) => o.op === "repoint").length}, usunięte duplikaty: ${ops.filter((o) => o.op === "delete").length}, dodane: ${ops.filter((o) => o.op === "add").length}, szablonów: ${touched.size}`)
  const lines = ["szablon;akcja;było;jest"]
  for (const o of ops) lines.push([tname(o.tpl), o.op, o.from ? name(o.from) : "", name(o.to)].map((s) => `"${String(s).replace(/"/g, "'")}"`).join(";"))
  writeFileSync(new URL("../../docs/media-r2/podmiana_zmiany.csv", import.meta.url), lines.join("\n"))
  console.log("lista zmian: docs/media-r2/podmiana_zmiany.csv")
  return ops
}

async function apply() {
  if (existsSync(BACKUP)) throw new Error("Kopia już istnieje — najpierw rollback albo usuń plik świadomie")
  const ops = simulate()
  const touched = [...new Set(ops.map((o) => o.tpl))]
  const swapRows = (await db.query(`select id::text, name, description, animated_gif_url, thumbnail_url, video_url, audio_cue_url,
      source_slug, migration_status from exercises where (migration_status = 'migrated' and source_slug = any($1)) or id = any($2::uuid[])`,
    [[...swapSlugs], swapExtra.map((s) => s.id)])).rows
  const backup = {
    created_at: new Date().toISOString(),
    template_items: items.filter((i) => touched.includes(i.template_id)),
    templates: touched,
    exercises: swapRows,
  }
  writeFileSync(BACKUP, JSON.stringify(backup, null, 1))
  console.log(`kopia: docs/audyt/podmiana-backup.json (${backup.template_items.length} pozycji, ${swapRows.length} ćwiczeń)`)

  await db.query("begin")
  try {
    for (const s of swapExtra) {
      await db.query(`insert into exercise_media_backup (exercise_id, animated_gif_url, thumbnail_url, video_url, audio_cue_url)
        select id, animated_gif_url, thumbnail_url, video_url, audio_cue_url from exercises where id = $1 on conflict (exercise_id) do nothing`, [s.id])
      await db.query(`update exercises set animated_gif_url = $2, thumbnail_url = $3, audio_cue_url = $4, video_url = null,
        source_slug = $5, migration_status = 'migrated' where id = $1`,
        [s.id, `${CDN}/loops/${s.slug}.mp4`, `${CDN}/posters/${s.slug}.jpg`, `${CDN}/cues/${s.slug}.mp3`, s.slug])
    }
    const d = await db.query(`update exercises e set description = o.description
      from jsonb_each_text($1::jsonb) o(slug, description) where e.source_slug = o.slug and e.migration_status = 'migrated'`, [JSON.stringify(opisy)])
    for (const o of ops) {
      if (o.op === "repoint") await db.query(`update program_template_items set exercise_id = $2 where id = $1`, [o.item, o.to])
      else if (o.op === "delete") await db.query(`delete from program_template_items where id = $1`, [o.item])
      else await db.query(`insert into program_template_items (template_id, exercise_id, "order", sets, reps, duration_seconds, rest_seconds)
        values ($1, $2, $3, $4, $5, $6, $7)`, [o.tpl, o.to, o.order, o.row.sets, o.row.reps, o.row.duration_seconds, o.row.rest_seconds])
    }
    await db.query("commit")
    console.log(`apply: media ${swapExtra.length}, opisy ${d.rowCount}, operacje na szablonach ${ops.length} (${touched.length} szablonów)`)
  } catch (e) {
    await db.query("rollback")
    throw e
  }
}

async function rollback() {
  const b = JSON.parse(readFileSync(BACKUP))
  await db.query("begin")
  try {
    await db.query(`delete from program_template_items where template_id = any($1::uuid[])`, [b.templates])
    for (const i of b.template_items)
      await db.query(`insert into program_template_items (id, template_id, exercise_id, "order", sets, reps, duration_seconds, rest_seconds, side, notes)
        values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`, [i.id, i.template_id, i.exercise_id, i.order, i.sets, i.reps, i.duration_seconds, i.rest_seconds, i.side, i.notes])
    for (const e of b.exercises)
      await db.query(`update exercises set description = $2, animated_gif_url = $3, thumbnail_url = $4, video_url = $5, audio_cue_url = $6,
        source_slug = $7, migration_status = $8 where id = $1`,
        [e.id, e.description, e.animated_gif_url, e.thumbnail_url, e.video_url, e.audio_cue_url, e.source_slug, e.migration_status])
    // Kopię mediów kasujemy tylko dla ćwiczeń, które podmienił TEN skrypt — te z migrate-media.mjs
    // (przed nami już 'migrated') muszą ją zachować, żeby `migrate-media.mjs rollback` przywrócił oryginał.
    const ours = b.exercises.filter((e) => e.migration_status !== "migrated").map((e) => e.id)
    await db.query(`delete from exercise_media_backup where exercise_id = any($1::uuid[])`, [ours])
    await db.query("commit")
    renameSync(BACKUP, BACKUP.replace(".json", `.przywrocony-${Date.now()}.json`))
    console.log(`rollback: ${b.templates.length} szablonów, ${b.exercises.length} ćwiczeń`)
  } catch (e) {
    await db.query("rollback")
    throw e
  }
}

try {
  if (cmd === "plan") await report()
  else if (cmd === "apply") { await report(); await apply() }
  else if (cmd === "rollback") await rollback()
  else throw new Error(`Nieznana komenda: ${cmd}`)
} finally {
  await db.end()
}
