import { estimateItemSeconds, estimateMinutes, formatSeconds, plural, restSecondsOf, specialKind, specialSeconds, exOf, type TimedItem } from "@/components/patient/session/model"

/** Podpisy z czasem treningu dla panelu. Liczy to samo, co aplikacja pacjenta. */

export { estimateMinutes, type TimedItem }

/** „około 25 min”; pusty zestaw nie ma czasu. */
export function timeLabel(items: TimedItem[]): string | null {
  return items.length ? minutesLabel(estimateMinutes(items)) : null
}

export function minutesLabel(minutes: number | null | undefined): string | null {
  return minutes ? `około ${minutes} min` : null
}

/** Czas jednego ćwiczenia w minutach; porady do przeczytania nie mają czasu. */
export function itemMinutes(item: TimedItem): number | null {
  const sec = estimateItemSeconds(item)
  return sec > 0 ? Math.max(1, Math.round(sec / 60)) : null
}

/** „około 15–30 min” dla protokołu, którego fazy trwają różnie. */
export function minutesRange(minutes: (number | null | undefined)[]): string | null {
  const known = minutes.filter((m): m is number => !!m)
  if (known.length === 0) return null
  const min = Math.min(...known)
  const max = Math.max(...known)
  return min === max ? `około ${min} min` : `około ${min}–${max} min`
}

/** „3 serie, 10 powt., 5 s, przerwa 30 s”. Przerwę pokazujemy tę, którą naprawdę dostanie pacjent. */
export function doseLabel(item: TimedItem): string {
  const kind = specialKind(exOf(item))
  if (kind === "advice" && !item.reps) return "Porada"
  if (kind && kind !== "advice") return formatSeconds(specialSeconds(item))
  const sets = item.sets && item.sets > 0 ? item.sets : null
  return [
    sets && `${sets} ${plural(sets, "seria", "serie", "serii")}`,
    item.reps && `${item.reps} powt.`,
    item.duration_seconds && formatSeconds(item.duration_seconds),
    !kind && sets && sets > 1 && `przerwa ${formatSeconds(restSecondsOf(item))}`,
  ].filter(Boolean).join(", ")
}
