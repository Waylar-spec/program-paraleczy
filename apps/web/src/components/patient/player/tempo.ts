/** How long a set counted in repetitions takes, so the player can run it on the
 * clock instead of asking for a tap after every set. */

type RepExercise = { name?: string | null; description?: string | null; both_sides?: boolean } | null | undefined

/** Both legs/arms/sides are trained within one set. */
const BOTH_SIDES = /jednostronne|jednonóż|na (każdą |obie |drugą )?(stron[ęy]|nog[ęi]|rękę|ręce)|zmień (stronę|nogę|rękę)/i
/** Slow lowering, or a contraction held for a few seconds in every repetition. */
const SLOW = /ekscentr|eccentric|nordic|quad set|bracing|napięcia pośladków|short foot|pseudo-łuk|tripod|mcgill|retrakcj|izometr/i
/** Big movements: in our own loops one rep of these takes 5.5–6 s, while bridges,
 * rows and bird-dogs take about 4 s (measured on the footage, 22.12.2026). */
const BIG_MOVE = /przysiad|squat|martwy ciąg|rdl|hip hinge|wykrok|lunge|step up|step down|cat-cow/i
/** One calm breath in and out. */
const BREATH = /oddech|oddychanie/i
/** "3 s w górę, 2 s pauza, 3 s w dół" */
const TEMPO = /(\d+)\s*s w górę\D+?(?:(\d+)\s*s pauz\S*\D+?)?(\d+)\s*s w dół/i

export function secondsPerRep(ex: RepExercise, notes?: string | null): number {
  const tempo = notes?.match(TEMPO)
  if (tempo) return Number(tempo[1]) + Number(tempo[2] ?? 0) + Number(tempo[3])
  const name = ex?.name ?? ""
  return BREATH.test(name) ? 8 : SLOW.test(name) || BIG_MOVE.test(name) ? 6 : 4
}

/** Czy z nazwy lub opisu ćwiczenia wynika, że w serii ćwiczą obie strony. */
export const trainsBothSides = (ex: RepExercise) => BOTH_SIDES.test(`${ex?.name ?? ""} ${ex?.description ?? ""}`)

export function repSetSeconds(reps: number | null | undefined, ex: RepExercise, notes?: string | null): number {
  const sides = ex?.both_sides || BOTH_SIDES.test(`${ex?.name ?? ""} ${notes ?? ""} ${ex?.description ?? ""}`) ? 2 : 1
  return (reps && reps > 0 ? reps : 10) * secondsPerRep(ex, notes) * sides
}
