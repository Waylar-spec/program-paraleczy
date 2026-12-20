export const fmt = (sec: number) => {
  const s = Math.max(0, Math.ceil(sec))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`
}

/** Polish counts take three forms: 1 ćwiczenie, 2–4 ćwiczenia, 5+ ćwiczeń
 * (the teens always take the last one). */
export function plural(n: number, one: string, few: string, many: string) {
  if (n === 1) return one
  const ones = n % 10
  const tens = n % 100
  return ones >= 2 && ones <= 4 && !(tens >= 12 && tens <= 14) ? few : many
}

export const exercisesWord = (n: number) => plural(n, "ćwiczenie", "ćwiczenia", "ćwiczeń")
export const setsWord = (n: number) => plural(n, "seria", "serie", "serii")
