import { specialKind, type ExerciseData } from "../session/model"

// Własne nagrania z gabinetu mają pierwszeństwo przed cudzymi (Physitrack) — także na zdjęciu u góry.
const OWN = /cdn\.fizjofy\.pl\/|\/exercise-media\/(loops|posters)\/|\/exercise-media\/[0-9a-f]{8}-[0-9a-f-]{27}\//i

/** Ćwiczenie na duże zdjęcie: pierwsze własne nagranie z kadrem, a gdy takiego nie ma — pierwsze z kadrem. */
export function photoExercise(list: (ExerciseData | null)[]): ExerciseData | null {
  const withStill = list.filter((e): e is ExerciseData => !!e?.thumbnail_url && !specialKind(e))
  return withStill.find((e) => OWN.test(e.thumbnail_url!)) ?? withStill[0] ?? null
}
