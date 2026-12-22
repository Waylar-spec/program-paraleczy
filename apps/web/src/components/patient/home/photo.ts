import { specialKind, type ExerciseData } from "../session/model"

// Własne nagrania z gabinetu mają pierwszeństwo przed cudzymi (Physitrack) — także na zdjęciu u góry.
const OWN = /cdn\.fizjofy\.pl\/|\/exercise-media\/(loops|posters)\/|\/exercise-media\/[0-9a-f]{8}-[0-9a-f-]{27}\//i

// Zdjęcia zastępcze dla programów bez ani jednego własnego kadru (pliki w public/hero).
const HERO = {
  hand: "/hero/dlon.jpg",
  elbow: "/hero/lokiec.jpg",
  shoulder: "/hero/bark.jpg",
  nerves: "/hero/neurodynamika.jpg",
}
const HERO_BY_NAME: [RegExp, string][] = [
  [/neurodynami/i, HERO.nerves],
  [/bark|stożk/i, HERO.shoulder],
  [/nadgarst|cieśni|quervain/i, HERO.hand],
  [/łok|epicondyl/i, HERO.elbow],
]
const HERO_BY_AREA: Record<string, string> = {
  "Ręka / Nadgarstek": HERO.hand,
  "Łokieć": HERO.elbow,
  "Bark": HERO.shoulder,
}

/** Najpierw nazwa programu (po operacji barku ćwiczy się też dłoń), potem okolica z największą liczbą ćwiczeń. */
function areaHero(name: string, list: ExerciseData[]): string | null {
  const byName = HERO_BY_NAME.find(([re]) => re.test(name))
  if (byName) return byName[1]
  const count = new Map<string, number>()
  for (const e of list) if (e.body_part) count.set(e.body_part, (count.get(e.body_part) ?? 0) + 1)
  const top = [...count].sort((a, b) => b[1] - a[1])[0]?.[0]
  return (top && HERO_BY_AREA[top]) || null
}

/** Duże zdjęcie programu: pierwsze własne nagranie z kadrem, potem zdjęcie okolicy, na końcu cudzy kadr. */
export function photoExercise(name: string, list: (ExerciseData | null)[]): ExerciseData | null {
  const plain = list.filter((e): e is ExerciseData => !!e && !specialKind(e))
  const withStill = plain.filter((e) => e.thumbnail_url)
  const own = withStill.find((e) => OWN.test(e.thumbnail_url!))
  if (own) return own
  const hero = plain.length > 0 ? areaHero(name, plain) : null
  if (hero) return { ...plain[0], thumbnail_url: hero, animated_gif_url: null, video_url: null }
  return withStill[0] ?? null
}
