// Media migration: Physitrack → own (Fizjofy) loops, voice cues and posters.
// Plan: media-migration/migracja.json (built by docs/media-r2/build_plan.py).
//
//   node --env-file=.env.local migrate-media.mjs status
//   node --env-file=.env.local migrate-media.mjs stage     # hidden: new exercises exist but production shows none of them
//   node --env-file=.env.local migrate-media.mjs apply     # go live: swap media on replaced exercises, publish new ones
//   node --env-file=.env.local migrate-media.mjs rollback  # undo apply (media restored from backup, new ones hidden again)
//
// "Hidden" works because the production library lists only rows owned by the
// clinician or marked public; staged rows have neither.
import pg from "pg"
import { readFileSync } from "fs"

const PRACTITIONER_ID = "9aa0657a-af0d-4225-af22-9b0610dc00c2"
const plan = JSON.parse(readFileSync(new URL("./media-migration/migracja.json", import.meta.url)))
const cmd = process.argv[2] ?? "status"

const db = new pg.Client({ connectionString: process.env.DATABASE_URL })
await db.connect()

async function ensureSchema() {
  await db.query(`
    alter table exercises add column if not exists migration_status text;
    alter table exercises add column if not exists source_slug text;
    create table if not exists exercise_media_backup (
      exercise_id uuid primary key references exercises(id) on delete cascade,
      animated_gif_url text, thumbnail_url text, video_url text, audio_cue_url text,
      backed_up_at timestamptz not null default now()
    );
    alter table exercise_media_backup enable row level security;
  `)
}

async function replaceTargets() {
  const { rows } = await db.query(`select id, name from exercises where name = any($1)`, [plan.replace.map(r => r.exercise_name)])
  const byName = new Map(rows.map(r => [r.name, r.id]))
  const missing = plan.replace.filter(r => !byName.has(r.exercise_name))
  if (missing.length) throw new Error("Brak w bazie: " + missing.map(r => r.exercise_name).join(", "))
  return plan.replace.map(r => ({ ...r, id: byName.get(r.exercise_name) }))
}

async function stage() {
  await ensureSchema()
  let added = 0, updated = 0
  for (const n of plan.new) {
    const fields = {
      name: n.name, name_en: n.name_en, description: n.description, body_part: n.body_part, category: n.category,
      difficulty: n.difficulty, default_sets: n.default_sets, default_reps: n.default_reps,
      default_duration_seconds: n.default_duration_seconds, default_rest_seconds: n.default_rest_seconds,
      animated_gif_url: n.animated_gif_url, thumbnail_url: n.thumbnail_url, audio_cue_url: n.audio_cue_url,
      exercise_type: "standard", source_slug: n.slug,
    }
    const cols = Object.keys(fields)
    const { rows } = await db.query(`select id from exercises where source_slug = $1`, [n.slug])
    if (rows.length) {
      // Content is refreshed; who sees it (owner, status) is left as it is.
      await db.query(`update exercises set ${cols.map((c, i) => `${c} = $${i + 2}`).join(", ")} where id = $1`, [rows[0].id, ...cols.map(c => fields[c])])
      updated++
    } else {
      await db.query(
        `insert into exercises (${cols.join(", ")}, practitioner_id, is_public, is_favorite, migration_status)
         values (${cols.map((_, i) => `$${i + 1}`).join(", ")}, null, false, false, 'staged')`,
        cols.map(c => fields[c]))
      added++
    }
  }
  await replaceTargets() // fails early if a replaced exercise was renamed
  console.log(`stage: dodane ${added}, odświeżone ${updated} (ukryte w produkcji)`)
}

async function apply() {
  await ensureSchema()
  const targets = await replaceTargets()
  await db.query("begin")
  try {
    for (const t of targets) {
      await db.query(
        `insert into exercise_media_backup (exercise_id, animated_gif_url, thumbnail_url, video_url, audio_cue_url)
         select id, animated_gif_url, thumbnail_url, video_url, audio_cue_url from exercises where id = $1
         on conflict (exercise_id) do nothing`, [t.id])
      await db.query(
        `update exercises set animated_gif_url = $2, thumbnail_url = $3, audio_cue_url = $4, video_url = null,
           source_slug = $5, migration_status = 'migrated' where id = $1`,
        [t.id, t.animated_gif_url, t.thumbnail_url, t.audio_cue_url, t.slug])
    }
    const pub = await db.query(
      `update exercises set practitioner_id = $1, migration_status = 'migrated'
       where migration_status = 'staged' and source_slug = any($2)`, [PRACTITIONER_ID, plan.new.map(n => n.slug)])
    await db.query("commit")
    console.log(`apply: podmienione ${targets.length}, opublikowane nowe ${pub.rowCount}`)
  } catch (e) {
    await db.query("rollback")
    throw e
  }
}

async function rollback() {
  await db.query("begin")
  try {
    const restored = await db.query(
      `update exercises e set animated_gif_url = b.animated_gif_url, thumbnail_url = b.thumbnail_url,
         video_url = b.video_url, audio_cue_url = b.audio_cue_url, migration_status = null, source_slug = null
       from exercise_media_backup b where b.exercise_id = e.id`)
    await db.query(`delete from exercise_media_backup`)
    const hidden = await db.query(
      `update exercises set practitioner_id = null, migration_status = 'staged'
       where migration_status = 'migrated' and source_slug = any($1)`, [plan.new.map(n => n.slug)])
    await db.query("commit")
    console.log(`rollback: przywrócone media ${restored.rowCount}, ukryte nowe ${hidden.rowCount}`)
  } catch (e) {
    await db.query("rollback")
    throw e
  }
}

async function status() {
  const has = (await db.query(`select 1 from information_schema.columns where table_name='exercises' and column_name='migration_status'`)).rowCount
  if (!has) return console.log("status: migracja nie rozpoczęta")
  console.table((await db.query(`select coalesce(migration_status,'—') status, count(*)::int from exercises group by 1`)).rows)
}

async function revalidate() {
  const res = await fetch("https://program.paraleczy.pl/api/revalidate-exercises", {
    method: "POST", headers: { "x-revalidate-secret": process.env.SUPABASE_SECRET_KEY },
  })
  console.log("odświeżenie listy ćwiczeń:", res.status)
}

try {
  if (cmd === "stage") await stage()
  else if (cmd === "apply") { await apply(); await revalidate() }
  else if (cmd === "rollback") { await rollback(); await revalidate() }
  else if (cmd !== "status") throw new Error(`Nieznana komenda: ${cmd}`)
  await status()
} finally {
  await db.end()
}
