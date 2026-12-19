"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import {
  X, Play, Pause, SkipBack, SkipForward, Volume2, VolumeX, Info, Check, Dumbbell, CheckCircle2,
} from "lucide-react"
import { VasPainModal } from "./VasPainModal"
import { hasMatchingVoiceCue } from "./VoiceCueButton"

// ─── Types ────────────────────────────────────────────────────────────────────

export type PlayerExercise = {
  id: string
  name: string
  description: string | null
  thumbnail_url: string | null
  animated_gif_url?: string | null
  video_url: string | null
  exercise_type?: string | null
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

/** Breathing and running/aerobic sessions have their own players. */
export function isGuidedExercise(item: PlayerItem) {
  const ex = exOf(item)
  if (!ex) return false
  return !["breathing", "running_intervals", "aerobic_session"].includes(ex.exercise_type ?? "")
}

function exOf(item: PlayerItem): PlayerExercise | null {
  return Array.isArray(item.exercises) ? item.exercises[0] ?? null : item.exercises
}

// ─── Session plan ─────────────────────────────────────────────────────────────

/** Time to get into position before each exercise; the voice cue plays here. */
const PREP_SEC = 10
/** "Trzy... dwa... jeden." lasts about 3 s and ends as the set starts. */
const COUNTDOWN_SEC = 3.2
/** Only used to estimate the total time on the start screen. */
const SEC_PER_REP = 4

type WorkStep =
  | { kind: "work"; ex: number; set: number; sets: number; mode: "time"; dur: number }
  | { kind: "work"; ex: number; set: number; sets: number; mode: "hold"; dur: number; reps: number; hold: number; relax: number }
  | { kind: "work"; ex: number; set: number; sets: number; mode: "reps"; reps: number | null }
type Step =
  | { kind: "prep"; ex: number; dur: number }
  | WorkStep
  | { kind: "rest"; ex: number; nextSet: number; sets: number; dur: number }

function stepDur(s: Step): number | null {
  return "dur" in s ? s.dur : null
}

function buildSteps(items: PlayerItem[]): Step[] {
  const steps: Step[] = []
  items.forEach((item, ex) => {
    const sets = Math.max(1, item.sets ?? 1)
    const reps = item.reps && item.reps > 0 ? item.reps : null
    const hold = item.duration_seconds && item.duration_seconds > 0 ? item.duration_seconds : null
    // The program's own rest wins over the exercise default; 0 means no rest.
    const rest = Math.min(180, Math.max(0, item.rest_seconds ?? exOf(item)?.default_rest_seconds ?? 30))

    steps.push({ kind: "prep", ex, dur: PREP_SEC })
    for (let set = 1; set <= sets; set++) {
      if (reps && hold && reps > 1) {
        // "10 × 10 s" = ten holds per set with a short release between them.
        const relax = hold >= 10 ? 3 : 2
        steps.push({ kind: "work", ex, set, sets, mode: "hold", reps, hold, relax, dur: reps * hold + (reps - 1) * relax })
      } else if (hold) {
        steps.push({ kind: "work", ex, set, sets, mode: "time", dur: hold })
      } else {
        // Reps go at the patient's own pace — the set ends when they say so.
        steps.push({ kind: "work", ex, set, sets, mode: "reps", reps })
      }
      if (set < sets && rest > 0) steps.push({ kind: "rest", ex, nextSet: set + 1, sets, dur: rest })
    }
  })
  return steps
}

function estimateTotalSec(steps: Step[]) {
  return steps.reduce((sum, s) => {
    const d = stepDur(s)
    if (d !== null) return sum + d
    return sum + (s.kind === "work" && s.mode === "reps" ? (s.reps ?? 10) * SEC_PER_REP : 0)
  }, 0)
}

const fmt = (sec: number) => {
  const s = Math.max(0, Math.ceil(sec))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`
}

// ─── Sounds ───────────────────────────────────────────────────────────────────

const SYSTEM = ["chime", "trzy-dwa-jeden", "ostatnie-dziesiec-sekund", "ostatnia-pozycja", "koniec-sesji", "seria-2", "seria-3", "seria-4", "seria-5"] as const
type SystemSound = (typeof SYSTEM)[number]

/** Plain <audio> elements rather than Web Audio: they ignore the iPhone's
 * silent switch the same way a video does, and need no CORS for the cue CDN.
 * iOS only lets an element play from code once it has played inside a tap,
 * so every element is "unlocked" by the Start button before the session. */
function useSounds() {
  const ref = useRef<{ sys: Record<string, HTMLAudioElement>; cue: HTMLAudioElement } | null>(null)
  const enabledRef = useRef(true)
  const cueWasPlaying = useRef(false)
  /** True from the moment a cue is requested until it ends or fails, so the
   * prep countdown can wait for the voice instead of talking over it. */
  const cuePending = useRef(false)

  const get = () => {
    if (!ref.current) {
      const sys: Record<string, HTMLAudioElement> = {}
      for (const name of SYSTEM) {
        const a = new Audio(`/audio/system/${name}.mp3`)
        a.preload = "auto"
        sys[name] = a
      }
      const cue = new Audio()
      cue.preload = "auto"
      ref.current = { sys, cue }
    }
    return ref.current
  }

  const unlock = async () => {
    const { sys, cue } = get()
    cue.src = "/audio/system/chime.mp3"
    const all = [...Object.values(sys), cue]
    await Promise.race([
      Promise.all(all.map(async (a) => {
        a.muted = true
        try { await a.play() } catch { /* unlock is best-effort */ }
        a.pause()
        a.currentTime = 0
        a.muted = false
      })),
      new Promise((r) => setTimeout(r, 1500)),
    ])
    for (const a of all) a.muted = false
  }

  const play = (name: SystemSound) => {
    if (!enabledRef.current) return
    const a = get().sys[name]
    try {
      a.currentTime = 0
      a.play().catch(() => {})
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
    const { sys, cue } = get()
    cueWasPlaying.current = !cue.paused && !cue.ended
    cue.pause()
    for (const a of Object.values(sys)) a.pause()
  }
  const resume = () => {
    if (cueWasPlaying.current && enabledRef.current) get().cue.play().catch(() => {})
    cueWasPlaying.current = false
  }

  const setEnabled = (on: boolean) => {
    enabledRef.current = on
    if (!on) {
      const { sys, cue } = get()
      cuePending.current = false
      cue.pause()
      for (const a of Object.values(sys)) a.pause()
    }
  }

  useEffect(() => () => {
    if (!ref.current) return
    ref.current.cue.pause()
    for (const a of Object.values(ref.current.sys)) a.pause()
  }, [])

  return { unlock, play, playCue, stopCue, pause, resume, setEnabled, cueLeft, expectCue }
}

/** Keep the phone's screen on while training. Released automatically when
 * the tab is hidden, so it's re-requested on return. */
function useWakeLock(active: boolean) {
  useEffect(() => {
    if (!active || typeof navigator === "undefined" || !("wakeLock" in navigator)) return
    type Lock = { release: () => Promise<void> }
    const wl = (navigator as Navigator & { wakeLock: { request: (t: "screen") => Promise<Lock> } }).wakeLock
    let lock: Lock | null = null
    const request = async () => {
      try { lock = await wl.request("screen") } catch { /* not allowed — fine */ }
    }
    const onVisible = () => { if (document.visibilityState === "visible") request() }
    request()
    document.addEventListener("visibilitychange", onVisible)
    return () => {
      document.removeEventListener("visibilitychange", onVisible)
      lock?.release().catch(() => {})
    }
  }, [active])
}

// ─── Media ────────────────────────────────────────────────────────────────────

function embedUrl(url: string): string | null {
  const yt = url.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/)
  if (yt) return `https://www.youtube.com/embed/${yt[1]}?autoplay=1&mute=1&loop=1&playlist=${yt[1]}&controls=0&playsinline=1&rel=0&modestbranding=1`
  const vi = url.match(/vimeo\.com\/(?:video\/)?(\d+)/)
  if (vi) return `https://player.vimeo.com/video/${vi[1]}?background=1&dnt=1`
  return null
}

const isVideoFile = (u: string) => /\.(mp4|webm|mov)(\?|$)/i.test(u)

/** Short loop first (it reads better on repeat than a full demo video),
 * then the full video, then a still. Always muted: the voice is the cue. */
function LoopMedia({ ex, playing }: { ex: PlayerExercise | null; playing: boolean }) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [failed, setFailed] = useState<string[]>([])

  const candidates = useMemo(() => {
    const list: { type: "video" | "img" | "embed"; src: string }[] = []
    if (!ex) return list
    const gif = ex.animated_gif_url
    if (gif) list.push({ type: isVideoFile(gif) ? "video" : "img", src: gif })
    if (ex.video_url) {
      const emb = embedUrl(ex.video_url)
      if (emb) list.push({ type: "embed", src: emb })
      else if (isVideoFile(ex.video_url)) list.push({ type: "video", src: ex.video_url })
    }
    if (ex.thumbnail_url) list.push({ type: "img", src: ex.thumbnail_url })
    return list
  }, [ex])
  const media = candidates.find((c) => !failed.includes(c.src))

  useEffect(() => {
    const v = videoRef.current
    if (!v) return
    v.muted = true
    if (playing) v.play().catch(() => {})
    else v.pause()
  }, [playing, media?.src])

  const onError = () => media && setFailed((f) => [...f, media.src])

  if (!media) {
    return (
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="w-20 h-20 rounded-full bg-white/5 flex items-center justify-center">
          <Dumbbell size={30} className="text-white/30" />
        </div>
      </div>
    )
  }
  if (media.type === "embed") {
    return <iframe src={media.src} className="absolute inset-0 w-full h-full pointer-events-none" allow="autoplay; encrypted-media" />
  }
  if (media.type === "video") {
    return (
      <video
        ref={videoRef}
        key={media.src}
        src={media.src}
        className="absolute inset-0 w-full h-full object-contain"
        muted loop playsInline autoPlay preload="auto"
        onError={onError}
      />
    )
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img key={media.src} src={media.src} alt={ex?.name ?? ""} className="absolute inset-0 w-full h-full object-contain" onError={onError} />
}

// ─── Player ───────────────────────────────────────────────────────────────────

interface Props {
  items: PlayerItem[]
  /** Called when the last set of an exercise is finished. */
  onExerciseDone: (itemId: string, pain: number | null) => Promise<void> | void
  onClose: () => void
}

type Phase = "intro" | "running" | "finished"

export function WorkoutPlayer({ items, onExerciseDone, onClose }: Props) {
  const steps = useMemo(() => buildSteps(items), [items])
  const totalEstimate = useMemo(() => estimateTotalSec(steps), [steps])
  const sounds = useSounds()
  // Read through a ref: the parent passes a fresh callback on every render,
  // and the tick effect would otherwise restart (and drop time) each time.
  const onDoneRef = useRef(onExerciseDone)
  useEffect(() => { onDoneRef.current = onExerciseDone }, [onExerciseDone])

  const [phase, setPhase] = useState<Phase>("intro")
  const [stepIdx, setStepIdx] = useState(0)
  const [elapsed, setElapsed] = useState(0)
  const [playing, setPlaying] = useState(true)
  const [voiceOn, setVoiceOn] = useState(true)
  const [infoOpen, setInfoOpen] = useState(false)
  const [exitOpen, setExitOpen] = useState(false)
  const [doneIds, setDoneIds] = useState<string[]>([])
  const [showVas, setShowVas] = useState(false)
  /** Mirrors pendingFinalRef for rendering. */
  const [hasPendingFinal, setHasPendingFinal] = useState(false)

  // The clock lives in refs so the 200 ms tick never has to re-subscribe.
  const stepIdxRef = useRef(0)
  const elapsedRef = useRef(0)
  const playingRef = useRef(true)
  const firedRef = useRef(new Set<string>())
  const lastTickRef = useRef(0)
  /** Prep steps stretched to fit their voice cue, by step index. */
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

  const fireOnce = (key: string, fn: () => void) => {
    const k = `${stepIdxRef.current}:${key}`
    if (firedRef.current.has(k)) return
    firedRef.current.add(k)
    fn()
  }

  const enterStep = useCallback((i: number) => {
    const s = steps[i]
    if (s.kind === "prep") {
      const cueEx = exOf(items[s.ex])
      const cue = cueEx && hasMatchingVoiceCue(cueEx) ? cueEx.audio_cue_url : null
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

  const finish = useCallback(() => {
    setPhase("finished")
    setPlaying(false)
    playingRef.current = false
    sounds.stopCue()
    sounds.play("koniec-sesji")
    if (pendingFinalRef.current) setShowVas(true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  /** `completed` = the step ran out or the patient confirmed the set, as
   * opposed to skipping ahead. Only completed exercises are logged. */
  const goTo = useCallback((i: number, completed: boolean) => {
    const cur = steps[stepIdxRef.current]
    const next = steps[i]
    if (completed && cur?.kind === "work" && cur.set === cur.sets && (!next || next.kind === "prep")) {
      const id = items[cur.ex].id
      if (cur.ex === items.length - 1) { pendingFinalRef.current = id; setHasPendingFinal(true) }
      else logItem(id, null)
    }
    if (i >= steps.length) { finish(); return }
    stepIdxRef.current = i
    delete prepDurRef.current[i]
    elapsedRef.current = 0
    lastTickRef.current = performance.now()
    setStepIdx(i)
    setElapsed(0)
    enterStep(i)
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

      const s = steps[stepIdxRef.current]
      let e = elapsedRef.current + delta
      let dur = stepDur(s)

      if (s.kind === "prep" && dur !== null) {
        // The spoken instruction runs 8–17 s, longer than the default prep.
        // Stretch the countdown so it finishes first, then 3-2-1 — the set
        // never starts mid-sentence and the countdown never talks over it.
        const cueLeft = sounds.cueLeft()
        if (cueLeft !== null) {
          const needed = e + Math.min(cueLeft, 30) + COUNTDOWN_SEC
          if (needed > (prepDurRef.current[stepIdxRef.current] ?? dur)) {
            const stretched = Number.isFinite(needed) ? needed : dur
            prepDurRef.current[stepIdxRef.current] = stretched
            setPrepDur({ step: stepIdxRef.current, dur: stretched })
          }
          // Still loading (duration unknown): hold before the countdown.
          if (!Number.isFinite(cueLeft) && dur - e <= COUNTDOWN_SEC) e = elapsedRef.current
        }
        dur = Math.max(dur, prepDurRef.current[stepIdxRef.current] ?? 0)
      }

      elapsedRef.current = e
      setElapsed(e)
      if (dur === null) return
      const left = dur - e

      if ((s.kind === "prep" || s.kind === "rest") && left <= COUNTDOWN_SEC) {
        fireOnce("321", () => sounds.play("trzy-dwa-jeden"))
      }
      if (s.kind === "work" && s.mode === "time" && dur >= 25 && left <= 10) {
        fireOnce("last10", () => sounds.play("ostatnie-dziesiec-sekund"))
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
  const start = async () => {
    await sounds.unlock()
    setPhase("running")
    playingRef.current = true
    setPlaying(true)
    goTo(0, false)
  }

  const togglePlay = () => {
    const next = !playingRef.current
    playingRef.current = next
    setPlaying(next)
    lastTickRef.current = performance.now()
    if (next) sounds.resume()
    else sounds.pause()
  }

  const toggleVoice = () => {
    const next = !voiceOn
    setVoiceOn(next)
    sounds.setEnabled(next)
    // Switching back on should be audible straight away.
    if (next && step?.kind === "prep" && playingRef.current) sounds.playCue(ex && hasMatchingVoiceCue(ex) ? ex.audio_cue_url : null)
  }

  const firstStepOf = (exIdx: number) => steps.findIndex((s) => s.ex === exIdx)
  const nextExercise = () => {
    if (!step) return
    const target = firstStepOf(step.ex + 1)
    if (target === -1) finish()
    else goTo(target, false)
  }
  const prevExercise = () => {
    if (!step) return
    const startOfThis = firstStepOf(step.ex)
    // Like a music player: back restarts this exercise unless you're at its very start.
    const target = stepIdx === startOfThis && elapsed < 2 && step.ex > 0 ? firstStepOf(step.ex - 1) : startOfThis
    goTo(target, false)
  }
  const advance = () => goTo(stepIdxRef.current + 1, true)

  const requestClose = () => {
    if (phase !== "running") { onClose(); return }
    if (playingRef.current) togglePlay()
    setExitOpen(true)
  }

  // ── Derived display ──
  const exCount = items.length
  /** How far through the current exercise's sets, for the top segments. */
  const exerciseProgress =
    !step || step.kind === "prep" ? 0
    : step.kind === "work" ? (step.set - 1 + (stepDur(step) ? Math.min(1, elapsed / stepDur(step)!) : 0.5)) / step.sets
    : (step.nextSet - 1) / step.sets
  const baseDur = step ? stepDur(step) : null
  const dur = baseDur !== null && step?.kind === "prep" && prepDur?.step === stepIdx ? Math.max(baseDur, prepDur.dur) : baseDur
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

  // ═══ Intro ═══
  if (phase === "intro") {
    const minutes = Math.max(1, Math.round(totalEstimate / 60))
    return (
      <div className="fixed inset-0 z-[60] bg-neutral-950 text-white flex flex-col">
        <div className="flex justify-end p-4">
          <button onClick={onClose} className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center" aria-label="Zamknij">
            <X size={18} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 pb-6 max-w-md mx-auto w-full">
          <p className="text-xs uppercase tracking-widest text-white/40 mb-2">Trening z prowadzeniem</p>
          <h1 className="text-2xl font-bold leading-tight">
            {exCount} {exCount === 1 ? "ćwiczenie" : exCount < 5 ? "ćwiczenia" : "ćwiczeń"} · ok. {minutes} min
          </h1>
          <p className="text-sm text-white/50 mt-2 leading-relaxed">
            Włącz dźwięk w telefonie. Przed każdym ćwiczeniem masz {PREP_SEC} sekund na ustawienie się,
            czas serii i przerw leci sam. Przy powtórzeniach ćwiczysz we własnym tempie i klikasz {"„Seria zrobiona”"}.
          </p>
          <ol className="mt-6 space-y-2">
            {items.map((it, i) => {
              const e = exOf(it)
              return (
                <li key={it.id} className="flex items-center gap-3 bg-white/5 rounded-xl px-3 py-2.5">
                  <span className="w-6 h-6 rounded-full bg-white/10 text-xs flex items-center justify-center shrink-0">{i + 1}</span>
                  <span className="text-sm flex-1 min-w-0 truncate">{e?.name}</span>
                  <span className="text-xs text-white/40 shrink-0">
                    {[it.sets && `${it.sets}×`, it.reps && `${it.reps}`, it.duration_seconds && `${it.duration_seconds}s`].filter(Boolean).join(" ")}
                  </span>
                </li>
              )
            })}
          </ol>
        </div>
        <div className="p-5 max-w-md mx-auto w-full">
          <button onClick={start} className="w-full h-14 rounded-2xl bg-green-500 hover:bg-green-600 text-white font-bold text-base flex items-center justify-center gap-2">
            <Play size={18} className="fill-white" /> Rozpocznij
          </button>
        </div>
      </div>
    )
  }

  // ═══ Finished ═══
  if (phase === "finished") {
    return (
      <div className="fixed inset-0 z-[60] bg-neutral-950 text-white flex flex-col items-center justify-center px-6 text-center">
        {showVas && (
          <VasPainModal
            onSubmit={(pain) => {
              setShowVas(false)
              const id = pendingFinalRef.current
              pendingFinalRef.current = null
              setHasPendingFinal(false)
              if (id) logItem(id, pain)
            }}
          />
        )}
        <div className="w-20 h-20 rounded-full bg-green-500/15 flex items-center justify-center mb-5">
          <CheckCircle2 size={40} className="text-green-400" />
        </div>
        <h1 className="text-2xl font-bold">Trening zakończony</h1>
        <p className="text-white/50 mt-2">
          Zaliczone ćwiczenia: {doneIds.length + (hasPendingFinal ? 1 : 0)} z {exCount}
        </p>
        <button
          onClick={() => {
            // Closing without rating still counts the last exercise.
            const id = pendingFinalRef.current
            pendingFinalRef.current = null
            setHasPendingFinal(false)
            if (id) logItem(id, null)
            onClose()
          }}
          className="mt-8 w-full max-w-xs h-12 rounded-2xl bg-white text-neutral-900 font-semibold"
        >
          Wróć do programu
        </button>
      </div>
    )
  }

  if (!step || !item) return null

  // ═══ Running ═══

  return (
    <div className="fixed inset-0 z-[60] bg-black text-white flex flex-col select-none">
      {exitOpen && (
        <div className="absolute inset-0 z-20 bg-black/70 flex items-end sm:items-center justify-center p-4">
          <div className="bg-neutral-900 rounded-2xl p-5 w-full max-w-sm">
            <p className="font-semibold">Zakończyć trening?</p>
            <p className="text-sm text-white/50 mt-1">Ukończone ćwiczenia zostały już zapisane.</p>
            <div className="flex gap-2 mt-5">
              <button onClick={() => { setExitOpen(false); togglePlay() }} className="flex-1 h-11 rounded-xl bg-white/10 text-sm">
                Ćwiczę dalej
              </button>
              <button onClick={onClose} className="flex-1 h-11 rounded-xl bg-red-500 text-sm font-semibold">
                Zakończ
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Top bar */}
      <div className="flex items-center gap-3 px-4 pt-4 pb-3 z-10">
        <button onClick={requestClose} className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center shrink-0" aria-label="Zakończ">
          <X size={17} />
        </button>
        <div className="flex-1 flex gap-1">
          {items.map((it, i) => (
            <div key={it.id} className="h-1 flex-1 rounded-full bg-white/15 overflow-hidden">
              <div
                className="h-full bg-white transition-all"
                style={{ width: `${i < step.ex ? 100 : i > step.ex ? 0 : Math.round(exerciseProgress * 100)}%` }}
              />
            </div>
          ))}
        </div>
        <button onClick={toggleVoice} className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center shrink-0" aria-label={voiceOn ? "Wycisz głos" : "Włącz głos"}>
          {voiceOn ? <Volume2 size={17} /> : <VolumeX size={17} className="text-white/50" />}
        </button>
      </div>

      {/* Media */}
      <div className="relative flex-1 min-h-0" onClick={togglePlay}>
        <LoopMedia key={step.ex} ex={ex} playing={playing} />
        {/* Prep keeps the clip fully visible — that's when the patient watches
            how to get into position. The countdown itself is in the panel. */}
        {step.kind === "prep" && (
          <div className="absolute top-3 inset-x-0 flex justify-center pointer-events-none">
            <span className="px-3 py-1.5 rounded-full bg-black/60 backdrop-blur text-xs font-semibold uppercase tracking-wider">
              Przygotuj się · {Math.ceil(left)}
            </span>
          </div>
        )}
        {step.kind === "rest" && (
          <div className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center text-center pointer-events-none">
            <p className="text-sm uppercase tracking-widest text-white/60">Przerwa</p>
            <p className="text-lg font-semibold mt-1">Następnie seria {step.nextSet} z {step.sets}</p>
          </div>
        )}
        {!playing && !exitOpen && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="w-16 h-16 rounded-full bg-black/60 flex items-center justify-center">
              <Pause size={28} />
            </div>
          </div>
        )}
      </div>

      {/* Bottom panel */}
      <div className="bg-neutral-900 rounded-t-3xl px-5 pt-4 pb-6 z-10">
        <div className="max-w-xl mx-auto">
          <div className="flex items-start gap-2">
            <div className="flex-1 min-w-0">
              <p className="text-[11px] text-white/40">Ćwiczenie {step.ex + 1} z {exCount}</p>
              <h2 className="text-lg font-bold leading-tight line-clamp-2">{ex?.name}</h2>
            </div>
            {(ex?.description || item.notes) && (
              <button onClick={() => setInfoOpen((v) => !v)} className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${infoOpen ? "bg-white text-neutral-900" : "bg-white/10"}`} aria-label="Instrukcja">
                <Info size={17} />
              </button>
            )}
          </div>

          {infoOpen && (
            <div className="mt-3 max-h-40 overflow-y-auto rounded-xl bg-white/5 px-3.5 py-3 space-y-2">
              {item.notes && <p className="text-sm text-amber-300 leading-relaxed">{item.notes}</p>}
              {ex?.description && <p className="text-sm text-white/70 leading-relaxed whitespace-pre-line">{ex.description}</p>}
            </div>
          )}

          {/* Main readout */}
          <div className="mt-4 flex items-end justify-between gap-4">
            <div>
              {step.kind === "work" ? (
                <p className="text-xs text-white/50">
                  Seria {step.set} z {step.sets}
                  {step.mode === "hold" && holdInfo && ` · powtórzenie ${holdInfo.rep} z ${step.reps}`}
                </p>
              ) : step.kind === "rest" ? (
                <p className="text-xs text-white/50">Odpocznij</p>
              ) : (
                <p className="text-xs text-white/50">
                  {[item.sets && `${item.sets} ${item.sets === 1 ? "seria" : item.sets < 5 ? "serie" : "serii"}`, item.reps && `${item.reps} powt.`, item.duration_seconds && `${item.duration_seconds} s`].filter(Boolean).join(" · ")}
                </p>
              )}
              <p className="text-5xl font-bold tabular-nums leading-none mt-1.5">
                {step.kind === "work" && step.mode === "reps"
                  ? (step.reps ? `${step.reps}×` : fmt(elapsed))
                  : step.kind === "work" && step.mode === "hold" && holdInfo
                    ? Math.ceil(holdInfo.left)
                    : fmt(left)}
              </p>
              <p className="text-xs text-white/40 mt-1.5 h-4">
                {step.kind === "work" && step.mode === "reps" && (step.reps ? `powtórzeń · ${fmt(elapsed)}` : "we własnym tempie")}
                {step.kind === "work" && step.mode === "hold" && holdInfo && (holdInfo.holding ? "Trzymaj" : "Rozluźnij")}
                {step.kind === "work" && step.mode === "time" && "pozostało"}
              </p>
            </div>
          </div>

          {dur !== null && (
            <div className="h-1.5 bg-white/10 rounded-full overflow-hidden mt-3">
              <div className="h-full bg-green-400 rounded-full" style={{ width: `${frac * 100}%` }} />
            </div>
          )}

          {/* Primary action */}
          <div className="mt-4">
            {step.kind === "work" && step.mode === "reps" ? (
              <button onClick={advance} className="w-full h-12 rounded-2xl bg-green-500 hover:bg-green-600 font-semibold flex items-center justify-center gap-2">
                <Check size={18} /> Seria zrobiona
              </button>
            ) : step.kind === "rest" ? (
              <button onClick={advance} className="w-full h-12 rounded-2xl bg-white/10 font-semibold">Pomiń przerwę</button>
            ) : step.kind === "prep" ? (
              <button onClick={advance} className="w-full h-12 rounded-2xl bg-white/10 font-semibold">Jestem gotowy — start</button>
            ) : (
              <div className="h-12" />
            )}
          </div>

          {/* Transport */}
          <div className="flex items-center justify-center gap-8 mt-3">
            <button onClick={prevExercise} className="w-11 h-11 rounded-full flex items-center justify-center text-white/70" aria-label="Poprzednie ćwiczenie">
              <SkipBack size={22} />
            </button>
            <button onClick={togglePlay} className="w-14 h-14 rounded-full bg-white text-neutral-900 flex items-center justify-center" aria-label={playing ? "Pauza" : "Wznów"}>
              {playing ? <Pause size={24} className="fill-neutral-900" /> : <Play size={24} className="fill-neutral-900 ml-0.5" />}
            </button>
            <button onClick={nextExercise} className="w-11 h-11 rounded-full flex items-center justify-center text-white/70" aria-label="Następne ćwiczenie">
              <SkipForward size={22} />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
