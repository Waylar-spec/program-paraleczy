// Start treningu jednym kliknięciem.
//
// iPhone pozwala odtwarzać dźwięk z kodu tylko tym elementom <audio>, które raz zagrały
// w trakcie dotknięcia. Odtwarzacz otwiera się już po przejściu na stronę programu, więc oba
// elementy żyją tutaj (poza komponentami) i odblokowuje je sam przycisk „Ćwicz teraz".
// Przejście <Link> nie przeładowuje dokumentu, więc odblokowanie zostaje.

import { BreathSound } from "./breathSound"

const SILENCE = "/audio/system/cisza.mp3"

let pair: { sfx: HTMLAudioElement; cue: HTMLAudioElement } | null = null
let ready: Promise<unknown> = Promise.resolve()

/** sfx = krótkie dźwięki systemowe, cue = instrukcje lektora. */
export function playerAudio() {
  if (!pair) {
    const sfx = new Audio()
    const cue = new Audio()
    sfx.preload = cue.preload = "auto"
    pair = { sfx, cue }
  }
  return pair
}

let breath: BreathSound | null = null
/** Dźwięk oddechówki w treningu; żyje tu z tego samego powodu co elementy audio. */
export const playerBreath = () => (breath ??= new BreathSound())

/** Wywołuj w obsłudze kliknięcia. Gra ciszę, więc wolny telefon nie odezwie się nie w porę. */
export function unlockPlayerAudio() {
  const { sfx, cue } = playerAudio()
  playerBreath().prime()
  ready = Promise.race([
    Promise.all([sfx, cue].map(async (a) => {
      a.src = SILENCE
      try { await a.play() } catch { /* bez dźwięku trening też ma ruszyć */ }
    })),
    new Promise((r) => setTimeout(r, 1500)),
  ])
}

export const playerAudioReady = () => ready

/** Prośba „otwórz ten program od razu w treningu". Znika po odświeżeniu strony i po 30 s. */
let pending: { programId: string; at: number } | null = null

export function requestQuickStart(programId: string) {
  unlockPlayerAudio()
  pending = { programId, at: Date.now() }
}
export const wantsQuickStart = (programId: string) =>
  pending?.programId === programId && Date.now() - pending.at < 30_000
export function clearQuickStart() {
  pending = null
  pendingExercise = null
}

/** Kliknięcie ćwiczenia na ekranie startowym: program otwiera się od razu na nim. */
let pendingExercise: { itemId: string; at: number } | null = null

export function requestExercise(itemId: string) {
  clearQuickStart()
  pendingExercise = { itemId, at: Date.now() }
}
export const wantsExercise = (itemId: string) =>
  pendingExercise?.itemId === itemId && Date.now() - pendingExercise.at < 30_000
