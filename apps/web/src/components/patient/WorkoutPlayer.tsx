"use client"

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react"
import { useWakeLock } from "@/lib/hooks/useWakeLock"
import {
  X, Play, Pause, SkipBack, SkipForward, Info, Check, ChevronsRight, Volume2, VolumeX,
} from "lucide-react"
import { VasPainModal } from "./VasPainModal"
import { voiceUrlOf } from "./VoiceCueButton"
import { LoopMedia, stillOf } from "./player/LoopMedia"
import { ExerciseCarousel, type ActiveCardView, type CarouselItem } from "./player/ExerciseCarousel"
import { playerAudio, playerAudioReady, playerBreath } from "./player/quickStart"
import { BreathStage } from "./player/BreathStage"
import { DEFAULT_CONFIG, breathSoundPref, planOf, saveBreathSoundPref, type BreathingConfig } from "./player/breathing"
import { SettingSwitch } from "./player/SettingSwitch"
import { PlayerFinish } from "./player/PlayerFinish"
import { EasierPhaseRequest } from "./EasierPhaseRequest"
import { saveSessionPain } from "@/lib/actions/patient-portal"
import { SessionFeedbackForm } from "@/components/feedback/SessionFeedbackForm"
import { GhostAction, PrimaryPill, Sheet, SheetClose } from "./player/Sheet"
import { fmt, setsWord } from "./player/format"
import { repSetSeconds } from "./player/tempo"
import { P } from "./player/theme"

// ─── Types ────────────────────────────────────────────────────────────────────

export type PlayerExercise = {
  id: string
  name: string
  description: string | null
  thumbnail_url: string | null
  animated_gif_url?: string | null
  video_url: string | null
  exercise_type?: string | null
  breathing_config?: BreathingConfig | null
  audio_cue_url?: string | null
  default_rest_seconds?: number | null
}

export type PlayerItem = {
  id: string
  sets: number | null
  reps: number | null
  duration_seconds: number | null
  rest_seconds?: number | null
  notes: string | null
  exercises: PlayerExercise | PlayerExercise[] | null
}

/** Walks, runs and advice stay outside: the phone is in a pocket then. */
export function isGuidedExercise(item: PlayerItem) {
  const ex = exOf(item)
  if (!ex) return false
  return !["running_intervals", "aerobic_session"].includes(ex.exercise_type ?? "")
}

function exOf(item: PlayerItem): PlayerExercise | null {
  return Array.isArray(item.exercises) ? item.exercises[0] ?? null : item.exercises
}

/** The rhythm of a breathing exercise, null for anything else. */
function breathOf(item: PlayerItem) {
  const ex = exOf(item)
  if (ex?.exercise_type !== "breathing") return null
  const config = ex.breathing_config ?? DEFAULT_CONFIG
  return { config, ...planOf(config, item.duration_seconds) }
}

// ─── Session plan ─────────────────────────────────────────────────────────────

/** Time to get into position before an exercise that has no voice instruction.
 * Exercises with one start straight away and the voice talks over the loop. */
const PREP_SEC = 5
/** "Trzy... dwa... jeden." lasts about 3 s and ends as the set starts. */
const COUNTDOWN_SEC = 3.2
/** One tap on "+15 s" during a set counted in repetitions. */
const EXTEND_SEC = 15
/** What is left of a set, at least, once its spoken instruction has ended. */
const AFTER_CUE_SEC = 15
const AUTO_KEY = "pp-auto-tempo"
/** Whether the patient wants the voice; tones always stay. */
const VOICE_KEY = "pp-lektor"
/** The welcome and wrap-up are just a card to read when the voice is off. */
const QUIET_TALK_SEC = 4

type WorkStep =
  | { kind: "work"; ex: number; set: number; sets: number; mode: "time"; dur: number }
  | { kind: "work"; ex: number; set: number; sets: number; mode: "hold"; dur: number; reps: number; hold: number; relax: number }
  | { kind: "work"; ex: number; set: number; sets: number; mode: "reps"; reps: number | null; est: number; dur?: number }
  | { kind: "work"; ex: number; set: 1; sets: 1; mode: "breath"; dur: number; cycle: number; cycles: number }
type Step =
  | { kind: "prep"; ex: number; dur: number }
  | WorkStep
  | { kind: "rest"; ex: number; nextSet: number; sets: number; dur: number }
  /** Spoken welcome before the first exercise and wrap-up after the last.
   * `ex` points at the neighbouring exercise so its loop plays underneath. */
  | { kind: "talk"; talk: TalkKind; ex: number; dur: number }

type TalkKind = "welcome" | "outro"
const TALK: Record<TalkKind, { url: string; dur: number }> = {
  welcome: { url: "/audio/system/powitanie-2.mp3", dur: 10 },
  outro: { url: "/audio/system/zakonczenie.mp3", dur: 17 },
}

function stepDur(s: Step, voice: boolean): number | null {
  if (s.kind === "talk" && !voice) return QUIET_TALK_SEC
  return s.dur ?? null
}

function hasCue(item: PlayerItem) {
  const ex = exOf(item)
  return !!ex && !!voiceUrlOf(ex)
}

/** The first set of an exercise that starts without a prep step: its voice
 * instruction plays as the set begins. */
function opensWithCue(steps: Step[], i: number) {
  const s = steps[i]
  return s?.kind === "work" && s.set === 1 && steps[i - 1]?.kind !== "prep"
}

function buildSteps(items: PlayerItem[], auto: boolean, voice: boolean): Step[] {
  const steps: Step[] = []
  if (items.length) steps.push({ kind: "talk", talk: "welcome", ex: 0, dur: TALK.welcome.dur })
  items.forEach((item, ex) => {
    const breath = breathOf(item)
    if (breath) {
      // Always a moment to sit down first, so no voice talks over the breathing.
      steps.push({ kind: "prep", ex, dur: PREP_SEC })
      steps.push({ kind: "work", ex, set: 1, sets: 1, mode: "breath", dur: breath.total, cycle: breath.cycle, cycles: breath.cycles })
      return
    }
    const sets = Math.max(1, item.sets ?? 1)
    const reps = item.reps && item.reps > 0 ? item.reps : null
    const hold = item.duration_seconds && item.duration_seconds > 0 ? item.duration_seconds : null
    // The program's own rest wins over the exercise default; 0 means no rest.
    const rest = Math.min(180, Math.max(0, item.rest_seconds ?? exOf(item)?.default_rest_seconds ?? 30))

    // The instruction doubles as time to get into position; without it the
    // patient gets a short countdown instead.
    if (!voice || !hasCue(item)) steps.push({ kind: "prep", ex, dur: PREP_SEC })
    for (let set = 1; set <= sets; set++) {
      if (reps && hold && reps > 1) {
        // "10 × 10 s" = ten holds per set with a short release between them.
        const relax = hold >= 10 ? 3 : 2
        steps.push({ kind: "work", ex, set, sets, mode: "hold", reps, hold, relax, dur: reps * hold + (reps - 1) * relax })
      } else if (hold) {
        steps.push({ kind: "work", ex, set, sets, mode: "time", dur: hold })
      } else {
        // Auto: the set runs for the time its reps take and moves on by itself.
        // Otherwise it goes at the patient's own pace and ends when they say so.
        const est = repSetSeconds(reps, exOf(item), item.notes)
        steps.push({ kind: "work", ex, set, sets, mode: "reps", reps, est, ...(auto ? { dur: est } : {}) })
      }
      if (set < sets && rest > 0) steps.push({ kind: "rest", ex, nextSet: set + 1, sets, dur: rest })
    }
  })
  if (items.length) steps.push({ kind: "talk", talk: "outro", ex: items.length - 1, dur: TALK.outro.dur })
  return steps
}

/** "3 serie, 10 powt." — what the clinician prescribed, in words. */
function doseOf(item: PlayerItem) {
  const breath = breathOf(item)
  if (breath) return `${Math.max(1, Math.round(breath.total / 60))} min`
  const sets = Math.max(1, item.sets ?? 1)
  const reps = item.reps && item.reps > 0 ? item.reps : null
  const hold = item.duration_seconds && item.duration_seconds > 0 ? item.duration_seconds : null
  const work = reps && hold && reps > 1 ? `${reps} × ${hold} s` : hold ? `${hold} s` : reps ? `${reps} powt.` : null
  return [`${sets} ${setsWord(sets)}`, work].filter(Boolean).join(", ")
}

/** The short figure inside an idle card's ring: the time of one set, or the
 * reps when the patient paces those sets themselves. */
function ringFigureOf(item: PlayerItem, auto: boolean) {
  const breath = breathOf(item)
  if (breath) return fmt(breath.total)
  const reps = item.reps && item.reps > 0 ? item.reps : null
  const hold = item.duration_seconds && item.duration_seconds > 0 ? item.duration_seconds : null
  if (auto && !hold) return fmt(repSetSeconds(reps, exOf(item), item.notes))
  if (reps && (!hold || reps > 1)) return `${reps}×`
  if (hold) return fmt(hold)
  return "–"
}

/** Phones on their side have too little height for the stacked layout. */
const LANDSCAPE_QUERY = "(orientation: landscape) and (max-height: 560px)"
function useIsLandscape() {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia(LANDSCAPE_QUERY)
      mq.addEventListener("change", cb)
      return () => mq.removeEventListener("change", cb)
    },
    () => window.matchMedia(LANDSCAPE_QUERY).matches,
    () => false,
  )
}

// ─── Sounds ───────────────────────────────────────────────────────────────────

const SYSTEM = ["chime", "trzy-dwa-jeden", "ostatnie-dziesiec-sekund", "ostatnia-pozycja", "koniec-sesji", "seria-2", "seria-3", "seria-4", "seria-5"] as const
type SystemSound = (typeof SYSTEM)[number]
/** Wordless, so they keep marking starts and ends with the voice off. */
const TONES: readonly SystemSound[] = ["chime", "koniec-sesji"]

/** Plain <audio> elements rather than Web Audio: they ignore the iPhone's
 * silent switch the same way a video does, and need no CORS for the cue CDN.
 * iOS only lets an element play from code once it has played inside a tap, so
 * the button that opens the player unlocks both (see player/quickStart.ts). */
function useSounds(voiceAtMount: boolean) {
  const ref = useRef<{ sfx: HTMLAudioElement; cue: HTMLAudioElement; cache: HTMLAudioElement[] } | null>(null)
  /** The voice only. */
  const enabledRef = useRef(voiceAtMount)
  const cueWasPlaying = useRef(false)
  /** True from the moment a cue is requested until it ends or fails, so the
   * prep countdown can wait for the voice instead of talking over it. */
  const cuePending = useRef(false)

  const get = () => {
    if (!ref.current) {
      // Never played — only warms the HTTP cache so the sounds start instantly.
      const cache = SYSTEM.map((name) => {
        const a = new Audio(`/audio/system/${name}.mp3`)
        a.preload = "auto"
        return a
      })
      ref.current = { ...playerAudio(), cache }
    }
    return ref.current
  }

  const play = (name: SystemSound) => {
    if (!enabledRef.current && !TONES.includes(name)) return
    const { sfx } = get()
    try {
      sfx.pause()
      sfx.src = `/audio/system/${name}.mp3`
      sfx.currentTime = 0
      sfx.play().catch(() => {})
    } catch { /* a missed sound must never stop the session */ }
  }

  const playCue = (url: string | null | undefined) => {
    const { cue } = get()
    cue.pause()
    cueWasPlaying.current = false
    cuePending.current = false
    if (!url || !enabledRef.current) return
    try {
      if (cue.src !== url) cue.src = url
      cue.currentTime = 0
      cuePending.current = true
      const done = () => { cuePending.current = false }
      cue.onended = done
      cue.onerror = done
      cue.play().catch(done)
    } catch { cuePending.current = false }
  }

  const stopCue = () => {
    const { cue } = get()
    cue.pause()
    cueWasPlaying.current = false
    cuePending.current = false
  }

  /** Seconds the current cue still has to say, or null if nothing is due. */
  const cueLeft = (): number | null => {
    if (!cuePending.current) return null
    const { cue } = get()
    if (!Number.isFinite(cue.duration) || cue.duration <= 0) return Infinity // still loading
    return Math.max(0, cue.duration - cue.currentTime)
  }

  /** Mark a cue as on its way before it actually starts (e.g. after a delay). */
  const expectCue = () => { if (enabledRef.current) cuePending.current = true }

  /** Pausing mid-sentence has to stop the voice; resuming finishes it. */
  const pause = () => {
    const { sfx, cue } = get()
    cueWasPlaying.current = !cue.paused && !cue.ended
    cue.pause()
    sfx.pause()
  }
  const resume = () => {
    if (cueWasPlaying.current && enabledRef.current) get().cue.play().catch(() => {})
    cueWasPlaying.current = false
  }

  const setEnabled = (on: boolean) => {
    enabledRef.current = on
    if (!on) {
      const { sfx, cue } = get()
      cuePending.current = false
      cue.pause()
      sfx.pause()
    }
  }

  useEffect(() => () => {
    if (!ref.current) return
    ref.current.cue.pause()
    ref.current.sfx.pause()
  }, [])

  const voiceOn = () => enabledRef.current

  return { play, playCue, stopCue, pause, resume, setEnabled, voiceOn, cueLeft, expectCue }
}

// ─── Player ───────────────────────────────────────────────────────────────────

interface Props {
  items: PlayerItem[]
  /** Called when the last set of an exercise is finished. */
  onExerciseDone: (itemId: string, pain: number | null) => Promise<void> | void
  onClose: () => void
  /** Patient access code + program id: enable the session feedback form after the pain rating. */
  kod?: string
  programId?: string
  /** Prośba o łatwiejszy etap pod podsumowaniem sesji. */
  easier?: { patientProtocolId: string; firstPhase: boolean; pendingSince: string | null } | null
}

type Phase = "running" | "finished"

export function WorkoutPlayer({ items, onExerciseDone, onClose, kod, programId, easier }: Props) {
  // The player only ever mounts after a tap, so localStorage is safe to read here.
  const [autoTempo, setAutoTempo] = useState(() => {
    try { return localStorage.getItem(AUTO_KEY) !== "0" } catch { return true }
  })
  const [voiceOn, setVoiceOn] = useState(() => {
    try { return localStorage.getItem(VOICE_KEY) !== "0" } catch { return true }
  })
  /** Breathing has its own sound, on even when the voice is off. */
  const [breathSound, setBreathSound] = useState(breathSoundPref)
  /** The voice setting the session started with: switching it mid-session must
   * not reshuffle the steps under the patient. */
  const [plannedVoice] = useState(voiceOn)
  const steps = useMemo(() => buildSteps(items, autoTempo, plannedVoice), [items, autoTempo, plannedVoice])
  const sounds = useSounds(voiceOn)
  // Read through a ref: the parent passes a fresh callback on every render,
  // and the tick effect would otherwise restart (and drop time) each time.
  const onDoneRef = useRef(onExerciseDone)
  useEffect(() => { onDoneRef.current = onExerciseDone }, [onExerciseDone])

  const [phase, setPhase] = useState<Phase>("running")
  const [stepIdx, setStepIdx] = useState(0)
  const [elapsed, setElapsed] = useState(0)
  const [playing, setPlaying] = useState(true)
  const [infoOpen, setInfoOpen] = useState(false)
  const [exitOpen, setExitOpen] = useState(false)
  const [doneIds, setDoneIds] = useState<string[]>([])
  const [showVas, setShowVas] = useState(false)
  const [showFeedback, setShowFeedback] = useState(false)
  /** Mirrors pendingFinalRef for rendering. */
  const [hasPendingFinal, setHasPendingFinal] = useState(false)
  /** The pain answer, echoed on the summary once given. */
  const [painGiven, setPainGiven] = useState<number | null>(null)
  /** Seconds actually spent training (pauses excluded), for the summary. */
  const activeSecRef = useRef(0)
  const [sessionSec, setSessionSec] = useState(0)
  /** A sheet paused the session; closing it resumes only if it was playing. */
  const resumeAfterSheetRef = useRef(false)
  const landscape = useIsLandscape()

  // The clock lives in refs so the 200 ms tick never has to re-subscribe.
  const stepIdxRef = useRef(0)
  const elapsedRef = useRef(0)
  const playingRef = useRef(true)
  const firedRef = useRef(new Set<string>())
  const lastTickRef = useRef(0)
  /** Steps stretched past their planned length, by step index: prep to fit
   * its voice cue, a set of reps when the patient asks for more time. */
  const prepDurRef = useRef<Record<number, number>>({})
  /** Same value for rendering (the ref is for the tick). */
  const [prepDur, setPrepDur] = useState<{ step: number; dur: number } | null>(null)
  /** The final exercise is logged after the pain rating, so it carries it. */
  const pendingFinalRef = useRef<string | null>(null)
  const loggedRef = useRef(new Set<string>())

  useWakeLock(phase === "running")

  const step = steps[stepIdx]
  const ex = step ? exOf(items[step.ex]) : null
  const item = step ? items[step.ex] : null
  const breath = useMemo(() => (item ? breathOf(item) : null), [item])
  const breathing = phase === "running" && step?.kind === "work" && step.mode === "breath"

  const fireOnce = (key: string, fn: () => void) => {
    const k = `${stepIdxRef.current}:${key}`
    if (firedRef.current.has(k)) return
    firedRef.current.add(k)
    fn()
  }

  const enterStep = useCallback((i: number) => {
    const s = steps[i]
    if (!sounds.voiceOn()) {
      // No voice: one tone when a set starts and one when it ends.
      // Breathing rings its own bells.
      const prev = steps[i - 1]
      const rings = (x?: Step) => x?.kind === "work" && x.mode !== "breath"
      if (rings(s) || rings(prev)) sounds.play("chime")
    } else if (s.kind === "talk") {
      sounds.playCue(TALK[s.talk].url)
    } else if (s.kind === "prep" || opensWithCue(steps, i)) {
      const cueEx = exOf(items[s.ex])
      const cue = cueEx ? voiceUrlOf(cueEx) : null
      const isLast = s.ex === items.length - 1 && items.length > 1
      if (isLast) {
        sounds.stopCue()
        sounds.play("ostatnia-pozycja")
        if (cue) sounds.expectCue()
        setTimeout(() => {
          // Only if the patient is still on this exercise and not paused.
          if (stepIdxRef.current === i && playingRef.current) sounds.playCue(cue)
        }, 1700)
      } else {
        sounds.playCue(cue)
      }
    } else if (s.kind === "work" && s.set >= 2 && s.set <= 5) {
      sounds.play(`seria-${s.set}` as SystemSound)
    } else if (s.kind === "rest") {
      sounds.play("chime")
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [steps, items])

  const logItem = useCallback(async (itemId: string, pain: number | null) => {
    if (loggedRef.current.has(itemId)) return
    loggedRef.current.add(itemId)
    setDoneIds((d) => [...d, itemId])
    try {
      await onDoneRef.current(itemId, pain)
    } catch {
      loggedRef.current.delete(itemId)
    }
  }, [])

  /** `quiet` = the spoken wrap-up already said goodbye, skip the jingle. */
  const finish = useCallback((quiet = false) => {
    setPhase("finished")
    setPlaying(false)
    playingRef.current = false
    sounds.stopCue()
    if (!quiet) sounds.play("koniec-sesji")
    setSessionSec(activeSecRef.current)
    setExitOpen(false)
    setInfoOpen(false)
    // Let the summary land before the pain question slides over it.
    // Asked also when the last exercise was skipped, as long as anything was done.
    if (pendingFinalRef.current || (kod && programId && loggedRef.current.size > 0)) setTimeout(() => setShowVas(true), 1200)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  /** `completed` = the step ran out or the patient confirmed the set, as
   * opposed to skipping ahead. Only completed exercises are logged — the last
   * set of an exercise counts once the player moves on to anything that isn't
   * this exercise (next one's prep or first set, or the wrap-up). */
  const goTo = useCallback((i: number, completed: boolean) => {
    const cur = steps[stepIdxRef.current]
    const next = steps[i]
    if (completed && cur?.kind === "work" && cur.set === cur.sets && (!next || next.kind === "talk" || next.ex !== cur.ex)) {
      const id = items[cur.ex].id
      if (cur.ex === items.length - 1) { pendingFinalRef.current = id; setHasPendingFinal(true) }
      else logItem(id, null)
    }
    if (i >= steps.length) { finish(cur?.kind === "talk" && sounds.voiceOn()); return }
    stepIdxRef.current = i
    delete prepDurRef.current[i]
    elapsedRef.current = 0
    lastTickRef.current = performance.now()
    setStepIdx(i)
    setElapsed(0)
    enterStep(i)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [steps, items, enterStep, finish, logItem])

  // ── Tick ──
  useEffect(() => {
    if (phase !== "running") return
    lastTickRef.current = performance.now()
    const t = setInterval(() => {
      const now = performance.now()
      const delta = (now - lastTickRef.current) / 1000
      lastTickRef.current = now
      if (!playingRef.current) return
      activeSecRef.current += delta

      const s = steps[stepIdxRef.current]
      let e = elapsedRef.current + delta
      let dur = stepDur(s, sounds.voiceOn())

      if ((s.kind === "prep" || s.kind === "talk") && dur !== null) {
        const tail = s.kind === "prep" ? COUNTDOWN_SEC : 0.8
        // The spoken instruction runs 8–17 s, longer than the default prep.
        // Stretch the countdown so it finishes first, then 3-2-1 — the set
        // never starts mid-sentence and the countdown never talks over it.
        const cueLeft = sounds.cueLeft()
        if (cueLeft !== null) {
          // Only a known length may stretch the step: guessing while the file
          // loads used to leave a 23 s welcome showing 0:41 for good.
          const needed = e + Math.min(cueLeft, 40) + tail
          if (Number.isFinite(cueLeft) && needed > (prepDurRef.current[stepIdxRef.current] ?? dur)) {
            prepDurRef.current[stepIdxRef.current] = needed
            setPrepDur({ step: stepIdxRef.current, dur: needed })
          }
          // Still loading (duration unknown): hold before the countdown.
          if (!Number.isFinite(cueLeft) && dur - e <= tail) e = elapsedRef.current
        }
        dur = Math.max(dur, prepDurRef.current[stepIdxRef.current] ?? 0)
      }

      const timedReps = s.kind === "work" && s.mode === "reps" && dur !== null
      if (s.kind === "work" && s.mode !== "hold" && dur !== null) {
        const i = stepIdxRef.current
        // The clock runs under the instruction. Only a set too short for that
        // is stretched, so some of it is always left once the voice is done.
        const cueLeft = opensWithCue(steps, i) ? sounds.cueLeft() : null
        if (cueLeft !== null && Number.isFinite(cueLeft)) {
          const needed = e + Math.min(cueLeft, 40) + Math.min(AFTER_CUE_SEC, dur)
          if (needed > Math.max(dur, prepDurRef.current[i] ?? 0) + 0.5) {
            prepDurRef.current[i] = needed
            setPrepDur({ step: i, dur: needed })
          }
        }
        dur = Math.max(dur, prepDurRef.current[i] ?? 0)
      }

      elapsedRef.current = e
      setElapsed(e)
      if (dur === null) return
      const left = dur - e

      if ((s.kind === "prep" || s.kind === "rest") && left <= COUNTDOWN_SEC) {
        fireOnce("321", () => sounds.play("trzy-dwa-jeden"))
      }
      if (s.kind === "work" && (s.mode === "time" || timedReps) && dur >= 25 && left <= 10) {
        if (!sounds.cueLeft()) fireOnce("last10", () => sounds.play("ostatnie-dziesiec-sekund"))
      }
      if (s.kind === "work" && s.mode === "hold") {
        // Chime at the end of every hold — the moment to let go.
        const cycle = s.hold + s.relax
        const k = Math.floor(e / cycle)
        if (e - k * cycle >= s.hold && k < s.reps - 1) fireOnce(`hold${k}`, () => sounds.play("chime"))
      }
      if (left <= 0) goTo(stepIdxRef.current + 1, true)
    }, 200)
    return () => clearInterval(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, steps, goTo])

  // ── Controls ──
  // Trening rusza od razu po otwarciu: kliknięcie, które go otworzyło, odblokowało też dźwięk.
  useEffect(() => {
    let alive = true
    playerAudioReady().then(() => { if (alive) goTo(0, false) })
    return () => { alive = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const togglePlay = () => {
    const next = !playingRef.current
    playingRef.current = next
    setPlaying(next)
    lastTickRef.current = performance.now()
    if (next) sounds.resume()
    else sounds.pause()
  }

  // A hidden tab stops the animation, so the breathing waits for the patient.
  useEffect(() => {
    if (!breathing) return
    const onHide = () => {
      if (document.visibilityState !== "hidden" || !playingRef.current) return
      playingRef.current = false
      setPlaying(false)
    }
    document.addEventListener("visibilitychange", onHide)
    return () => document.removeEventListener("visibilitychange", onHide)
  }, [breathing])
  useEffect(() => () => playerBreath().close(), [])

  const toggleBreathSound = () => {
    setBreathSound(!breathSound)
    saveBreathSoundPref(!breathSound)
  }

  const toggleAutoTempo = () => {
    const next = !autoTempo
    setAutoTempo(next)
    // Zmiana w trakcie serii: zegar tej serii rusza od nowa, żeby nie skończyła się od razu.
    const s = steps[stepIdxRef.current]
    if (s?.kind === "work" && s.mode === "reps") {
      delete prepDurRef.current[stepIdxRef.current]
      elapsedRef.current = 0
      setElapsed(0)
    }
    try { localStorage.setItem(AUTO_KEY, next ? "1" : "0") } catch { /* only a preference */ }
  }

  const toggleVoice = () => {
    const next = !voiceOn
    setVoiceOn(next)
    sounds.setEnabled(next)
    try { localStorage.setItem(VOICE_KEY, next ? "1" : "0") } catch { /* only a preference */ }
    // Switching back on should be audible straight away.
    if (next && step?.kind === "talk" && playingRef.current) sounds.playCue(TALK[step.talk].url)
    if (next && (step?.kind === "prep" || (step?.kind === "work" && step.set === 1)) && playingRef.current) sounds.playCue(ex ? voiceUrlOf(ex) : null)
  }

  const firstStepOf = (exIdx: number) => steps.findIndex((s) => s.ex === exIdx && s.kind !== "talk")
  const outroIdx = steps.findIndex((s) => s.kind === "talk" && s.talk === "outro")
  const nextExercise = () => {
    if (!step) return
    if (step.kind === "talk") { goTo(stepIdxRef.current + 1, false); return }
    const target = firstStepOf(step.ex + 1)
    if (target !== -1) goTo(target, false)
    else if (outroIdx !== -1) goTo(outroIdx, false)
    else finish()
  }
  const prevExercise = () => {
    if (!step) return
    if (step.kind === "talk") { goTo(step.talk === "welcome" ? 0 : firstStepOf(step.ex), false); return }
    const startOfThis = firstStepOf(step.ex)
    // Like a music player: back restarts this exercise unless you're at its very start.
    const target = stepIdx === startOfThis && elapsed < 2 && step.ex > 0 ? firstStepOf(step.ex - 1) : startOfThis
    goTo(target, false)
  }
  const advance = () => goTo(stepIdxRef.current + 1, true)
  /** Slower today, or a longer hold: the current set gets more time. */
  const extendSet = () => {
    const i = stepIdxRef.current
    const s = steps[i]
    if (s.kind !== "work" || s.mode === "hold" || s.mode === "breath" || !s.dur) return
    const next = Math.max(s.dur, prepDurRef.current[i] ?? 0) + EXTEND_SEC
    prepDurRef.current[i] = next
    firedRef.current.delete(`${i}:last10`)
    setPrepDur({ step: i, dur: next })
  }

  /** Sheets pause the session underneath and give it back as they found it. */
  const pauseForSheet = () => {
    resumeAfterSheetRef.current = playingRef.current
    if (playingRef.current) togglePlay()
  }
  const resumeFromSheet = () => {
    if (resumeAfterSheetRef.current && !playingRef.current) togglePlay()
    resumeAfterSheetRef.current = false
  }

  const requestClose = () => {
    if (phase !== "running") { onClose(); return }
    pauseForSheet()
    setExitOpen(true)
  }
  const closeExit = () => { setExitOpen(false); resumeFromSheet() }
  const openInfo = () => { pauseForSheet(); setInfoOpen(true) }
  const closeInfo = () => { setInfoOpen(false); resumeFromSheet() }

  const closeFinished = () => {
    // Closing without rating still counts the last exercise.
    const id = pendingFinalRef.current
    pendingFinalRef.current = null
    setHasPendingFinal(false)
    if (id) logItem(id, null)
    onClose()
  }

  // ── Derived display ──
  const exCount = items.length
  const exerciseCards = useMemo<CarouselItem[]>(() => items.map((it) => {
    const e = exOf(it)
    return {
      id: it.id,
      name: e?.name ?? "Ćwiczenie",
      still: stillOf(e),
      idleLabel: doseOf(it),
      idleRing: ringFigureOf(it, autoTempo),
      sets: breathOf(it) ? 1 : Math.max(1, it.sets ?? 1),
      breath: !!breathOf(it),
    }
  }), [items, autoTempo])
  const carouselItems = useMemo<CarouselItem[]>(() => [
    { id: "__welcome", name: "Witaj w programie", still: null, icon: "hello", idleLabel: "Wstęp", idleRing: "", sets: 1 },
    ...exerciseCards,
    { id: "__outro", name: "Podsumowanie", still: null, icon: "finish", idleLabel: "Zakończenie", idleRing: "", sets: 1 },
  ], [exerciseCards])
  const baseDur = step ? stepDur(step, voiceOn) : null
  const dur = baseDur !== null && (step?.kind === "prep" || step?.kind === "talk" || (step?.kind === "work" && step.mode !== "hold")) && prepDur?.step === stepIdx ? Math.max(baseDur, prepDur.dur) : baseDur
  const left = dur !== null ? Math.max(0, dur - elapsed) : 0
  const frac = dur ? Math.min(1, elapsed / dur) : 0

  let holdInfo: { rep: number; holding: boolean; left: number } | null = null
  if (step?.kind === "work" && step.mode === "hold") {
    const cycle = step.hold + step.relax
    const k = Math.min(step.reps - 1, Math.floor(elapsed / cycle))
    const into = elapsed - k * cycle
    const holding = into < step.hold || k === step.reps - 1
    holdInfo = { rep: k + 1, holding, left: holding ? step.hold - into : cycle - into }
  }


  const doneCount = doneIds.length + (hasPendingFinal ? 1 : 0)

  // ═══ Finished ═══
  if (phase === "finished") {
    return (
      <PlayerFinish
        doneCount={doneCount}
        total={exCount}
        minutes={Math.round(sessionSec / 60)}
        pain={painGiven}
        onClose={closeFinished}
        extra={
          easier && kod && !showVas && !showFeedback ? (
            <EasierPhaseRequest
              kod={kod}
              patientProtocolId={easier.patientProtocolId}
              firstPhase={easier.firstPhase}
              pendingSince={easier.pendingSince}
              defaultOpen={(painGiven ?? 0) >= 5}
              className=""
            />
          ) : null
        }
      >
        {showVas && (
          <VasPainModal
            onSubmit={(pain) => {
              setShowVas(false)
              const id = pendingFinalRef.current
              pendingFinalRef.current = null
              setHasPendingFinal(false)
              setPainGiven(pain)
              if (id) logItem(id, pain)
              else if (kod && programId && pain !== null) saveSessionPain({ kod, programId, pain }).catch(() => {})
              if (kod && programId) setShowFeedback(true)
            }}
          />
        )}
        {showFeedback && kod && programId && (
          <SessionFeedbackForm
            kod={kod}
            programId={programId}
            onDone={() => setShowFeedback(false)}
            onSkip={() => setShowFeedback(false)}
          />
        )}
      </PlayerFinish>
    )
  }

  if (!step || !item) return null

  // ═══ Running ═══

  const setLabel = (s: WorkStep) => (s.sets > 1 ? `Seria ${s.set} z ${s.sets}` : s.mode === "reps" ? "1 seria" : "Aktualna pozycja")
  let view: ActiveCardView
  if (step.kind === "talk") {
    view = {
      label: step.talk === "welcome" ? (voiceOn ? "Wstęp, posłuchaj" : "Wstęp") : "Koniec treningu",
      labelColor: step.talk === "welcome" ? P.accent : P.success,
      ringProgress: frac,
      ringColor: step.talk === "welcome" ? "#fff" : P.success,
      ringContent: fmt(left),
    }
  } else if (step.kind === "prep") {
    view = {
      label: "Przygotuj się",
      labelColor: P.accent,
      ringProgress: frac,
      ringColor: "#fff",
      ringContent: <span className="text-[16px]">{Math.ceil(left)}</span>,
    }
  } else if (step.kind === "rest") {
    view = {
      label: `Przerwa, dalej seria ${step.nextSet}`,
      labelColor: P.success,
      ringProgress: frac,
      ringColor: P.success,
      ringContent: fmt(left),
    }
  } else if (step.mode === "hold" && holdInfo) {
    const phaseLen = holdInfo.holding ? step.hold : step.relax
    view = {
      label: `${setLabel(step)}, ${holdInfo.rep}/${step.reps}`,
      labelColor: P.accent,
      ringProgress: 1 - holdInfo.left / phaseLen,
      ringColor: holdInfo.holding ? P.accent : P.success,
      ringContent: <span className="text-[16px]">{Math.ceil(holdInfo.left)}</span>,
    }
  } else if (step.mode === "breath") {
    view = {
      label: `Oddech ${Math.min(step.cycles, Math.floor(elapsed / step.cycle) + 1)} z ${step.cycles}`,
      labelColor: P.accent,
      ringProgress: frac,
      ringColor: P.accent,
      ringContent: fmt(left),
    }
  } else if (step.mode === "reps") {
    view = {
      label: dur !== null && step.reps ? `${setLabel(step)}, ${step.reps} powt.` : setLabel(step),
      labelColor: P.accent,
      ringProgress: dur !== null ? frac : step.set / step.sets,
      ringColor: P.accent,
      ringContent: dur !== null ? fmt(left) : step.reps ? `${step.reps}×` : fmt(elapsed),
      segments: dur === null && step.sets > 1 ? Array.from({ length: step.sets - 1 }, (_, i) => (i + 1) / step.sets) : undefined,
    }
  } else {
    view = { label: setLabel(step), labelColor: P.accent, ringProgress: frac, ringColor: P.accent, ringContent: fmt(left) }
  }

  const trackFrac = dur !== null ? frac : step.kind === "work" ? (step.set - 1) / step.sets : 0

  const extendButton = (
    <button type="button" onClick={extendSet} className="h-12 px-3.5 rounded-full text-[14.5px] font-semibold tabular-nums whitespace-nowrap transition active:scale-[0.97] shrink-0" style={{ background: P.chip }} aria-label={`Dodaj ${EXTEND_SEC} sekund`}>
      +{EXTEND_SEC} s
    </button>
  )

  let action: ReactNode
  if (step.kind === "talk") {
    action = (
      <button type="button" onClick={() => goTo(stepIdxRef.current + 1, false)} className="w-full h-12 rounded-full bg-white text-[#0b0b0c] text-[15px] font-semibold flex items-center justify-center gap-1.5 transition active:scale-[0.97]">
        {step.talk === "welcome" ? "Zaczynamy" : "Zobacz podsumowanie"} <ChevronsRight size={17} />
      </button>
    )
  } else if (step.kind === "work" && step.mode === "reps" && step.dur) {
    action = (
      <div className="w-full flex items-center justify-center gap-2.5">
        {extendButton}
        <button type="button" onClick={advance} className="h-12 px-4 rounded-full text-[14.5px] font-semibold whitespace-nowrap flex items-center justify-center gap-1.5 transition active:scale-[0.97]" style={{ background: P.chip }}>
          <Check size={17} strokeWidth={2.8} /> Już zrobione
        </button>
      </div>
    )
  } else if (step.kind === "work" && step.mode === "reps") {
    action = (
      <button type="button" onClick={advance} className="w-full h-12 rounded-full bg-white text-[#0b0b0c] text-[15px] font-semibold flex items-center justify-center gap-2 transition active:scale-[0.97]">
        <Check size={18} strokeWidth={2.8} /> Seria zrobiona
      </button>
    )
  } else if (step.kind === "prep") {
    action = (
      <button type="button" onClick={advance} className="w-full h-12 rounded-full text-[14.5px] font-semibold flex items-center justify-center gap-1.5 active:opacity-75" style={{ background: P.chip }}>
        Jestem gotowy <ChevronsRight size={17} />
      </button>
    )
  } else if (step.kind === "rest") {
    action = (
      <button type="button" onClick={advance} className="w-full h-12 rounded-full text-[14.5px] font-semibold flex items-center justify-center gap-1.5 active:opacity-75" style={{ background: "rgba(74,222,128,0.14)", color: P.success }}>
        Pomiń przerwę <ChevronsRight size={17} />
      </button>
    )
  } else {
    // Timed set: the clock runs on its own, but the patient can finish the set
    // early and still have it counted (the skip arrow doesn't count it).
    const doneEarly = (
      <button type="button" onClick={advance} className="h-12 px-4 rounded-full text-[14.5px] font-semibold whitespace-nowrap flex items-center justify-center gap-1.5 transition active:scale-[0.97] shrink-0" style={{ background: P.chip }}>
        <Check size={17} strokeWidth={2.8} /> {step.set < step.sets ? "Seria zrobiona" : "Zrobione"}
      </button>
    )
    action = step.mode === "hold" && holdInfo ? (
      <div className="w-full flex items-center justify-between gap-3">
        <p className="pl-2 text-[17px] font-semibold tracking-[-0.01em]" style={{ color: holdInfo.holding ? "#fff" : P.success }} aria-live="polite">
          {holdInfo.holding ? "Trzymaj" : "Rozluźnij"}
        </p>
        {doneEarly}
      </div>
    ) : (
      <div className="w-full flex items-center justify-center gap-2.5">
        {step.mode === "breath" ? null : extendButton}
        {doneEarly}
      </div>
    )
  }

  const iconBtn = "w-11 h-11 rounded-full flex items-center justify-center shrink-0 active:bg-white/10 transition-colors"

  const cluster = (
    <>
      <ExerciseCarousel
        items={carouselItems}
        active={step.kind === "talk" ? (step.talk === "welcome" ? 0 : exCount + 1) : step.ex + 1}
        view={view}
        doneIds={stepIdx > 0 ? ["__welcome", ...doneIds] : doneIds}
        onSelect={(i) => goTo(i === 0 ? 0 : i > exCount ? outroIdx : firstStepOf(i - 1), false)}
      />

      <div className="max-w-xl mx-auto w-full px-8 mt-5">
        <div className="h-1 rounded-full overflow-hidden" style={{ background: "rgba(255,255,255,0.18)" }}>
          <div className="h-full rounded-full bg-white transition-[width] duration-200 ease-linear" style={{ width: `${Math.round(trackFrac * 1000) / 10}%` }} />
        </div>
        <div className="flex justify-between mt-2.5 text-[12.5px] tabular-nums" style={{ color: "#9a9a9a" }}>
          <span>{fmt(elapsed)}</span>
          <span>{dur !== null ? fmt(dur) : "we własnym tempie"}</span>
        </div>
      </div>

      <div className="flex items-center justify-center gap-11 mt-3">
        <button type="button" onClick={prevExercise} className={iconBtn} aria-label="Poprzednie ćwiczenie">
          <SkipBack size={24} className="fill-white" />
        </button>
        <button
          type="button"
          onClick={togglePlay}
          className="w-[62px] h-[62px] rounded-full flex items-center justify-center transition active:scale-95"
          style={{ background: "rgba(255,255,255,0.1)" }}
          aria-label={playing ? "Pauza" : "Wznów"}
        >
          {playing ? <Pause size={26} className="fill-white" strokeWidth={0} /> : <Play size={26} className="fill-white ml-1" strokeWidth={0} />}
        </button>
        <button type="button" onClick={nextExercise} className={iconBtn} aria-label="Następne ćwiczenie">
          <SkipForward size={24} className="fill-white" />
        </button>
      </div>

      <div className="max-w-xl mx-auto w-full px-4 mt-3 flex items-center gap-3">
        {(() => {
          const on = breathing ? breathSound : voiceOn
          const label = breathing ? "Dźwięk" : "Lektor"
          return (
            <button type="button" role="switch" onClick={breathing ? toggleBreathSound : toggleVoice} className={`${iconBtn} flex-col gap-0.5`} aria-label={label} aria-checked={on} style={on ? undefined : { color: P.text2 }}>
              {on ? <Volume2 size={20} /> : <VolumeX size={20} />}
              <span className="text-[10px] font-medium leading-none">{label}</span>
            </button>
          )
        })()}
        <div className="flex-1 min-w-0 h-12 flex items-center justify-center">{action}</div>
        <button type="button" onClick={openInfo} className={iconBtn} aria-label="Jak wykonać ćwiczenie">
          <Info size={21} />
        </button>
      </div>
    </>
  )

  const still = breath ? null : stillOf(ex)

  return (
    <div className={`fixed inset-0 z-[60] bg-black text-white flex select-none ${landscape ? "flex-row" : "flex-col"}`}>

      <div className="relative flex-1 min-h-0 min-w-0 flex flex-col">
        {/* Top bar */}
        <div className="relative z-10 flex items-center justify-between gap-3 px-5 shrink-0" style={{ paddingTop: "max(12px, env(safe-area-inset-top))" }}>
          <div className="h-[50px] flex items-center">
            <button type="button" onClick={requestClose} className="w-[38px] h-[38px] rounded-full flex items-center justify-center active:opacity-70" style={{ background: P.glass }} aria-label="Zamknij trening">
              <X size={16} strokeWidth={2.4} />
            </button>
          </div>
          <span className="text-[13px] font-semibold tabular-nums" style={{ color: P.text2 }}>
            {step.kind === "talk" ? (step.talk === "welcome" ? "Wstęp" : "Koniec") : `${step.ex + 1} / ${exCount}`}
          </span>
          <button type="button" onClick={requestClose} className="h-[38px] px-[18px] rounded-full text-[13.5px] font-semibold active:opacity-70" style={{ background: P.glass }}>
            Zakończ trening
          </button>
        </div>

        {/* Footage, centred in whatever height is left */}
        <div className="relative flex-1 min-h-0 my-2" onClick={togglePlay}>
          {breath ? (
            <BreathStage
              key={step.ex}
              config={breath.config}
              programSeconds={item.duration_seconds}
              ready={step.kind === "prep"}
              active={breathing}
              playing={playing}
              soundOn={breathSound}
              sound={playerBreath}
              elapsedRef={elapsedRef}
              lastTickRef={lastTickRef}
            />
          ) : (
            <LoopMedia key={step.ex} ex={ex} playing={playing} mark={step.kind !== "talk"} />
          )}

          {step.kind === "prep" && (
            <div className="absolute top-2 inset-x-0 flex justify-center pointer-events-none">
              <span className="px-3.5 py-1.5 rounded-full bg-black/60 backdrop-blur text-[15px] font-semibold">
                Przygotuj się <span className="tabular-nums">{Math.ceil(left)}</span>
              </span>
            </div>
          )}

          {step.kind === "talk" && (
            <div className="absolute inset-0 bg-black/70 backdrop-blur-[4px] flex flex-col items-center justify-center text-center px-8 pointer-events-none animate-in fade-in duration-300">
              {step.talk === "welcome" ? (
                <>
                  <p className="text-[15px] font-semibold" style={{ color: P.accent }}>Wstęp</p>
                  <p className="mt-3 text-[28px] font-semibold tracking-[-0.03em] leading-tight">Witaj w programie</p>
                  <ul className="mt-5 space-y-2.5 text-left text-[15px] leading-[1.4] max-w-sm" style={{ color: "#d4d4d4" }}>
                    <li>• {voiceOn ? "Przy każdym ćwiczeniu usłyszysz krótką instrukcję — ćwicz razem z nagraniem." : "Ćwicz razem z nagraniem. Gong oznacza początek i koniec serii."}</li>
                    <li>• Ćwicz spokojnie, we własnym tempie, oddychaj swobodnie.</li>
                    <li>• <span className="text-white font-semibold">Ostry lub narastający ból = przerwij</span> i napisz do fizjoterapeuty.</li>
                  </ul>
                </>
              ) : (
                <>
                  <p className="text-[15px] font-semibold" style={{ color: P.success }}>Koniec treningu</p>
                  <p className="mt-3 text-[28px] font-semibold tracking-[-0.03em] leading-tight">Świetna robota!</p>
                  <p className="mt-3 text-[15px]" style={{ color: "#d4d4d4" }}>Ukończone ćwiczenia: {doneCount} z {exCount}</p>
                  <p className="mt-1.5 text-[14px] max-w-xs" style={{ color: P.text2 }}>Regularność jest ważniejsza niż intensywność.</p>
                </>
              )}
            </div>
          )}

          {step.kind === "rest" && (
            <div className="absolute inset-0 bg-black/60 backdrop-blur-[3px] flex flex-col items-center justify-center text-center pointer-events-none animate-in fade-in duration-300">
              <p className="text-[15px] font-semibold" style={{ color: P.success }}>Przerwa</p>
              <p className="text-[64px] font-semibold tabular-nums leading-none mt-3 tracking-[-0.03em]">{fmt(left)}</p>
              <p className="text-[15px] mt-3" style={{ color: P.text2 }}>Następnie seria {step.nextSet} z {step.sets}</p>
            </div>
          )}

          {!playing && !exitOpen && !infoOpen && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="w-16 h-16 rounded-full bg-black/60 backdrop-blur flex items-center justify-center">
                <Play size={26} className="fill-white ml-1" strokeWidth={0} />
              </div>
            </div>
          )}
        </div>
      </div>

      <div
        className={landscape ? "relative shrink-0 flex flex-col justify-center py-3" : "relative shrink-0"}
        style={landscape
          ? { width: "min(400px, 48%)", paddingRight: "env(safe-area-inset-right)" }
          : { paddingBottom: "max(16px, env(safe-area-inset-bottom))" }}
      >
        {cluster}
      </div>

      {infoOpen && (
        <Sheet label="Jak wykonać" onClose={closeInfo} bg={P.cardAlt} radius={24}>
          <div className="px-5 pt-3">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-[19px] font-semibold tracking-[-0.02em]">Jak wykonać</h3>
              <SheetClose onClick={closeInfo} />
            </div>
            {still && (
              <div className="w-full aspect-video rounded-[14px] overflow-hidden" style={{ background: P.card }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={still} alt="" className="w-full h-full object-cover" />
              </div>
            )}
            <p className="mt-4 text-[18px] font-semibold tracking-[-0.02em] leading-snug">{ex?.name}</p>
            <p className="mt-1 text-[13px]" style={{ color: P.text2 }}>{doseOf(item)}</p>
            {item.notes && (
              <div className="mt-4 rounded-[14px] p-3.5" style={{ background: P.card }}>
                <p className="text-[15px] font-semibold" style={{ color: P.accent }}>Wskazówka od fizjoterapeuty</p>
                <p className="mt-1.5 text-[14.5px] leading-[1.45] text-white/90 whitespace-pre-line">{item.notes}</p>
              </div>
            )}
            <p className="mt-3 text-[14.5px] leading-[1.45] whitespace-pre-line" style={{ color: P.text2 }}>
              {ex?.description?.trim() || "Opis tego ćwiczenia pojawi się wkrótce. Na razie kieruj się nagraniem i przerwij, jeśli poczujesz ostry ból."}
            </p>
            <div className="mt-5 border-t border-white/10 pt-4">
              <SettingSwitch
                title="Sam przechodź dalej"
                text={autoTempo
                  ? "Kolejne serie i ćwiczenia włączają się same."
                  : "Po każdej serii klikasz „Seria zrobiona”."}
                on={autoTempo}
                onToggle={toggleAutoTempo}
              />
            </div>
          </div>
        </Sheet>
      )}

      {exitOpen && (
        <Sheet label="Zakończyć trening?" onClose={closeExit} grabber={false}>
          <div className="px-6 pt-6">
            <h3 className="text-[22px] font-semibold tracking-[-0.03em]">Zakończyć trening?</h3>
            <p className="mt-2.5 text-[14.5px] leading-[1.45]" style={{ color: P.text2 }}>
              {doneCount > 0
                ? `Masz za sobą ${doneCount} z ${exCount} ćwiczeń. Ukończone ćwiczenia są już zapisane.`
                : "Nie ukończono jeszcze żadnego ćwiczenia w tej sesji."}
            </p>
            <div className="mt-[22px]">
              <PrimaryPill onClick={closeExit}>Wróć do treningu</PrimaryPill>
            </div>
            <div className="mt-1">
              {doneCount > 0 && <GhostAction onClick={() => finish()}>Zakończ i zobacz podsumowanie</GhostAction>}
              <GhostAction muted={doneCount > 0} onClick={onClose}>
                {doneCount > 0 ? "Wyjdź bez podsumowania" : "Wyjdź z treningu"}
              </GhostAction>
            </div>
          </div>
        </Sheet>
      )}
    </div>
  )
}
