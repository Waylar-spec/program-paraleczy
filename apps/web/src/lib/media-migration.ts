import plan from "../../media-migration/migracja.json"

type Media = { animated_gif_url: string; thumbnail_url: string; audio_cue_url: string | null; video_url: null }

const byName = new Map<string, Media>(
  plan.replace.map((r) => [
    r.exercise_name,
    { animated_gif_url: r.animated_gif_url, thumbnail_url: r.thumbnail_url, audio_cue_url: r.audio_cue_url, video_url: null },
  ]),
)

/** Preview deployments and local dev show exercises as they will look after
 * `migrate-media.mjs apply`; production shows the database as it is. After
 * apply the database already holds these values, so this changes nothing. */
const PREVIEW = process.env.VERCEL_ENV === "preview" || process.env.NODE_ENV === "development"

export function withMigratedMedia<T extends { name: string }>(ex: T): T {
  if (!PREVIEW) return ex
  const media = byName.get(ex.name)
  if (!media) return ex
  const out: Record<string, unknown> = { ...ex }
  for (const [k, v] of Object.entries(media)) if (k in ex) out[k] = v
  return out as T
}
