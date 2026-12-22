/**
 * Fizjoterapeuci widoczni w czacie pacjenta. Gabinet ma jedno konto, więc w bazie nie ma
 * osobnej kolumny „do kogo”: wiadomości do Asi (i od niej) mają na początku treści znacznik.
 * Bez znacznika = Wojtek, tak jak we wszystkich starszych rozmowach.
 */
export const THERAPISTS = {
  wojtek: { id: "wojtek", name: "Wojciech Dymek", short: "Wojtek", to: "do Wojtka", role: "Fizjoterapeuta", avatar: "/avatars/terapeuta.webp" },
  asia: { id: "asia", name: "Joanna Dymek", short: "Asia", to: "do Asi", role: "Fizjoterapeutka", avatar: "/avatars/asia.webp" },
} as const

export type TherapistId = keyof typeof THERAPISTS
export const THERAPIST_IDS: TherapistId[] = ["wojtek", "asia"]

export const isTherapistId = (v: unknown): v is TherapistId => v === "wojtek" || v === "asia"

export const ASIA_TAG = "[do: asia]"
/** Wzorzec do zapytań LIKE. */
export const ASIA_LIKE = `${ASIA_TAG}%`

export function withoutTherapistTag(content: string) {
  return content.startsWith(ASIA_TAG) ? content.slice(ASIA_TAG.length).replace(/^\n/, "") : content
}

export function withTherapistTag(therapist: TherapistId, content: string) {
  const clean = withoutTherapistTag(content)
  return therapist === "asia" ? `${ASIA_TAG}\n${clean}` : clean
}

/** Wiersz z bazy → czysta treść i osoba, której dotyczy. */
export function readTherapist<T extends { content: string }>(row: T): T & { therapist: TherapistId } {
  const asia = row.content.startsWith(ASIA_TAG)
  return { ...row, content: withoutTherapistTag(row.content), therapist: asia ? "asia" : "wojtek" }
}
