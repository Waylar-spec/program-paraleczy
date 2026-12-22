"use client"
/* eslint-disable @next/next/no-img-element -- trzy nałożone warstwy logo z public/, bez optymalizacji */

// Ćwiczenie oddechowe prowadzone przez logo Para Leczy: przy wdechu kula rośnie,
// a skrzydła się rozkładają, przy zatrzymaniu wszystko stoi, przy wydechu opada.
// Czas liczony jest z zegara przeglądarki, a nie z liczby tyknięć, więc sesja
// trwa dokładnie tyle, ile ma trwać.

import { useCallback, useEffect, useRef, useState } from "react"
import { CheckCircle2, Pause, Play, Volume2, VolumeX, Wind, X } from "lucide-react"
import { useWakeLock } from "@/lib/hooks/useWakeLock"
import { plural } from "./session/model"
import { BreathSound, type BreathKind } from "./player/breathSound"

// ─── Typy ─────────────────────────────────────────────────────────────────────

export type BreathingPhase = {
  label: string
  cue: string
  duration: number
}

export type BreathingConfig = {
  pattern: string
  sessionDuration?: number   // sekundy; 0 = licz cykle
  sessionCycles?: number     // używane, gdy sessionDuration === 0
  color: "emerald" | "navy" | "purple" | "amber"
  phases: BreathingPhase[]
}

interface Props {
  item: { duration_seconds: number | null; notes: string | null }
  exercise: {
    name: string
    description: string | null
    breathing_config?: BreathingConfig | null
  }
  isDone: boolean
  onMark: () => void
  onClose: () => void
  onNext: () => void
  hasNext: boolean
  /** Podgląd dla fizjoterapeuty: bez zaliczania ćwiczenia. */
  preview?: boolean
}

const DEFAULT_CONFIG: BreathingConfig = {
  pattern: "coherence",
  sessionDuration: 300,
  color: "emerald",
  phases: [
    { label: "Wdech", cue: "nosem", duration: 5.5 },
    { label: "Wydech", cue: "nosem", duration: 5.5 },
  ],
}

const COLOR: Record<BreathingConfig["color"], string> = {
  emerald: "#10b981",
  navy: "#2d6ae0",
  purple: "#8b5cf6",
  amber: "#d98a06",
}

/** Sekundy na zajęcie pozycji, zanim ruszy pierwszy wdech. */
const LEAD_IN = 4
const SOUND_KEY = "pl-oddech-dzwiek"

// ─── Obliczenia ───────────────────────────────────────────────────────────────

function kindOf(label: string): BreathKind {
  const l = label.toLowerCase()
  if (l.includes("wydech")) return "out"
  if (l.includes("wdech")) return "in"
  return "hold"
}

/** Program może skrócić lub wydłużyć sesję; całość kończy się pełnym wydechem. */
function planOf(config: BreathingConfig, programSeconds: number | null) {
  const cycle = config.phases.reduce((s, p) => s + p.duration, 0) || 1
  const seconds = programSeconds && programSeconds > 0 ? programSeconds : config.sessionDuration || 0
  const cycles = seconds > 0 ? Math.max(1, Math.round(seconds / cycle)) : config.sessionCycles ?? 4
  return { cycle, cycles, total: cycles * cycle }
}

function momentAt(elapsed: number, phases: BreathingPhase[], cycle: number) {
  const t = Math.max(0, elapsed)
  const round = Math.floor(t / cycle)
  let left = t - round * cycle
  for (let i = 0; i < phases.length; i++) {
    if (left < phases[i].duration || i === phases.length - 1) {
      return { round, index: i, inPhase: Math.min(left, phases[i].duration) }
    }
    left -= phases[i].duration
  }
  return { round, index: 0, inPhase: 0 }
}

/** 0 = pusto (po wydechu), 1 = pełny wdech. */
function opennessAt(phases: BreathingPhase[], index: number, inPhase: number): number {
  const kind = kindOf(phases[index].label)
  if (kind === "hold") {
    for (let k = 1; k <= phases.length; k++) {
      const prev = kindOf(phases[(index - k + phases.length) % phases.length].label)
      if (prev !== "hold") return prev === "in" ? 1 : 0
    }
    return 0
  }
  const eased = (1 - Math.cos(Math.PI * Math.min(1, inPhase / phases[index].duration))) / 2
  return kind === "in" ? eased : 1 - eased
}

const clock = (sec: number) => {
  const s = Math.max(0, Math.ceil(sec))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`
}

const pl = (n: number) => String(n).replace(".", ",")

// ─── Logo, które oddycha ──────────────────────────────────────────────────────

/** Wygląd sterowany zmienną CSS --o (0–1), ustawianą co klatkę. */
function BreathingLogo({ hex, orbRef, children }: {
  hex: string
  orbRef: React.RefObject<HTMLDivElement | null>
  children?: React.ReactNode
}) {
  const layer = "absolute inset-0 h-full w-full select-none"
  return (
    <div
      ref={orbRef}
      aria-hidden
      className="pl-oddech relative flex h-[min(76vw,38vh,320px)] w-[min(76vw,38vh,320px)] items-center justify-center"
      style={{ "--o": 0 } as React.CSSProperties}
    >
      <div className="pl-oddech-aura absolute inset-0 rounded-full" style={{ background: `radial-gradient(circle, ${hex}66, ${hex}1f 55%, transparent 70%)` }} />
      <div className="pl-oddech-fala absolute inset-[6%] rounded-full border" style={{ borderColor: `${hex}66` }} />
      <div
        className="pl-oddech-kula absolute inset-[11%] rounded-full"
        style={{ background: `radial-gradient(circle at 38% 30%, ${hex}, ${hex}b8 60%, ${hex}80)`, boxShadow: `0 0 70px 8px ${hex}59, inset 0 0 40px rgba(255,255,255,.14)` }}
      />
      <div className="pl-oddech-logo absolute inset-[24%]">
        <img src="/brand/logo-laska.png" alt="" draggable={false} className={layer} />
        <img src="/brand/logo-skrzydlo-lewe.png" alt="" draggable={false} className={`${layer} pl-oddech-lewe`} />
        <img src="/brand/logo-skrzydlo-prawe.png" alt="" draggable={false} className={`${layer} pl-oddech-prawe`} />
      </div>
      {children}
    </div>
  )
}

// ─── Komponent ────────────────────────────────────────────────────────────────

export function BreathingPlayer({ item, exercise, isDone, onMark, onClose, onNext, hasNext, preview }: Props) {
  const config = exercise.breathing_config ?? DEFAULT_CONFIG
  const phases = config.phases
  const hex = COLOR[config.color] ?? COLOR.emerald
  const { cycle, cycles, total } = planOf(config, item.duration_seconds)

  const [stage, setStage] = useState<"intro" | "run" | "done">("intro")
  const [paused, setPaused] = useState(false)
  /** Ujemny czas = odliczanie przed pierwszym wdechem. */
  const [elapsed, setElapsed] = useState(-LEAD_IN)
  // Odtwarzacz montuje się dopiero po kliknięciu, więc localStorage jest już dostępny.
  const [soundOn, setSoundOn] = useState(() => {
    try { return localStorage.getItem(SOUND_KEY) !== "0" } catch { return true }
  })

  const orbRef = useRef<HTMLDivElement | null>(null)
  const elapsedRef = useRef(-LEAD_IN)
  const soundRef = useRef<BreathSound | null>(null)

  const running = stage === "run" && !paused
  useWakeLock(running)

  useEffect(() => () => { soundRef.current?.close(); soundRef.current = null }, [])

  const pause = useCallback(() => { soundRef.current?.pause(); setPaused(true) }, [])

  // Schowana karta zatrzymuje animację — zatrzymaj też czas i dźwięk.
  useEffect(() => {
    if (!running) return
    const onHide = () => { if (document.visibilityState === "hidden") pause() }
    document.addEventListener("visibilitychange", onHide)
    return () => document.removeEventListener("visibilitychange", onHide)
  }, [running, pause])

  useEffect(() => {
    if (!running) return
    let frame = 0
    let last: number | null = null
    let shown = Math.ceil(elapsedRef.current * 10)
    let step = ""
    {
      // Wznowienie w środku fazy nie powtarza dzwonka.
      const m = momentAt(elapsedRef.current, phases, cycle)
      if (elapsedRef.current > 0) step = `${m.round}/${m.index}`
    }
    const tick = (now: number) => {
      elapsedRef.current += last === null ? 0 : (now - last) / 1000
      last = now
      const t = elapsedRef.current
      if (t >= total) {
        orbRef.current?.style.setProperty("--o", "0")
        soundRef.current?.finish()
        setElapsed(total)
        setStage("done")
        return
      }
      if (t >= 0) {
        const m = momentAt(t, phases, cycle)
        const key = `${m.round}/${m.index}`
        if (key !== step) {
          step = key
          soundRef.current?.phase(kindOf(phases[m.index].label), phases[m.index].duration - m.inPhase)
        }
        orbRef.current?.style.setProperty("--o", opennessAt(phases, m.index, m.inPhase).toFixed(4))
      }
      const tenth = Math.ceil(t * 10)
      if (tenth !== shown) { shown = tenth; setElapsed(t) }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [running, phases, cycle, total])

  function start() {
    elapsedRef.current = -LEAD_IN
    setElapsed(-LEAD_IN)
    soundRef.current ??= new BreathSound()
    soundRef.current.start(soundOn)
    setPaused(false)
    setStage("run")
  }

  function togglePause() {
    if (paused) { soundRef.current?.resume(); setPaused(false) } else pause()
  }

  function toggleSound() {
    const next = !soundOn
    setSoundOn(next)
    soundRef.current?.setOn(next)
    try { localStorage.setItem(SOUND_KEY, next ? "1" : "0") } catch { /* tylko preferencja */ }
  }

  const leadIn = elapsed < 0
  const now = momentAt(elapsed, phases, cycle)
  const phase = phases[now.index]
  const left = Math.max(1, Math.ceil(phase.duration - now.inPhase))
  const rhythm = phases.map((p) => pl(p.duration)).join(" – ")

  const primary = "flex h-[54px] w-full items-center justify-center gap-2.5 rounded-full text-[16px] font-semibold transition-opacity active:opacity-80"
  const secondary = "h-11 w-full rounded-full text-[14px] text-white/55 transition-colors hover:text-white/80"
  const round = "flex h-[42px] w-[42px] items-center justify-center rounded-full bg-white/10 text-white/80 transition-colors hover:bg-white/20"

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={exercise.name}
      className="fixed inset-0 z-50 flex flex-col bg-[#0d0f1a] text-white"
      style={{ backgroundImage: `radial-gradient(90% 60% at 50% 38%, ${hex}2e, transparent 70%)` }}
    >
      <div className="flex shrink-0 items-center gap-3 px-5 pb-2 pt-[max(20px,env(safe-area-inset-top))]">
        <button type="button" onClick={onClose} aria-label="Zamknij" className={round}><X size={19} /></button>
        <p className="min-w-0 flex-1 truncate text-center text-[14px] font-semibold text-white/85">
          {stage === "intro" ? "" : exercise.name}
        </p>
        <button type="button" onClick={toggleSound} aria-pressed={soundOn} aria-label={soundOn ? "Wyłącz dźwięk" : "Włącz dźwięk"} className={round}>
          {soundOn ? <Volume2 size={19} /> : <VolumeX size={19} />}
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex min-h-full max-w-[480px] flex-col items-center justify-center px-6 py-3">
          <BreathingLogo hex={hex} orbRef={orbRef} />

          {stage === "intro" ? (
            <div className="mt-3 w-full text-center">
              <h1 className="text-[25px] font-medium leading-[30px] tracking-[-0.6px]">{exercise.name}</h1>
              <p className="mt-2 text-[14px] text-white/60 tabular-nums">
                {rhythm} s · {config.sessionDuration || item.duration_seconds ? `${Math.max(1, Math.round(total / 60))} min` : `${cycles} ${plural(cycles, "oddech", "oddechy", "oddechów")}`}
              </p>
              {exercise.description ? (
                <p className="mt-4 whitespace-pre-line text-left text-[14.5px] leading-[22px] text-white/70">{exercise.description}</p>
              ) : null}
              {item.notes ? (
                <div className="mt-4 rounded-[14px] bg-white/[0.06] px-4 py-3 text-left">
                  <p className="text-[12px] font-semibold text-white/60">Wskazówka od fizjoterapeuty</p>
                  <p className="mt-1 whitespace-pre-line text-[14.5px] leading-[21px] text-white/90">{item.notes}</p>
                </div>
              ) : null}
            </div>
          ) : (
            <div className="mt-5 h-[118px] text-center">
              {stage === "done" ? (
                <>
                  <p className="text-[30px] font-semibold tracking-[-0.6px]">Gotowe</p>
                  <p className="mt-1.5 text-[15px] text-white/65">Wróć do zwykłego oddechu i wstań powoli.</p>
                </>
              ) : leadIn ? (
                <>
                  <p className="text-[30px] font-semibold tracking-[-0.6px]">Przygotuj się</p>
                  <p className="mt-1.5 text-[15px] text-white/65">Usiądź wygodnie i spokojnie wypuść powietrze</p>
                </>
              ) : (
                <>
                  <p className="text-[30px] font-semibold leading-none tracking-[-0.6px]" aria-live="polite">{phase.label}</p>
                  <p className="mt-1.5 h-[22px] text-[15px] text-white/65">{phase.cue}</p>
                  <p className="mt-1 text-[38px] font-semibold leading-none tabular-nums" aria-hidden>{left}</p>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="mx-auto w-full max-w-[480px] shrink-0 space-y-2 px-6 pb-[max(24px,env(safe-area-inset-bottom))] pt-3">
        {stage === "intro" ? (
          <>
            <button type="button" onClick={start} className={`${primary} bg-white text-black`}><Wind size={19} /> Zacznij oddychać</button>
            {!preview && !isDone ? (
              <button type="button" onClick={onMark} className={secondary}>Już zrobione, oznacz jako ukończone</button>
            ) : null}
          </>
        ) : stage === "run" ? (
          <>
            <div className="h-[3px] overflow-hidden rounded-full bg-white/10">
              <div className="h-full rounded-full bg-white" style={{ width: `${Math.max(0, elapsed / total) * 100}%` }} />
            </div>
            <div className="flex justify-between pb-2 text-[13px] tabular-nums text-white/60">
              <span>Oddech {Math.min(now.round + 1, cycles)} z {cycles}</span>
              <span>{clock(total - Math.max(0, elapsed))}</span>
            </div>
            <button type="button" onClick={togglePause} className={`${primary} bg-white/12 text-white`}>
              {paused ? <><Play size={18} className="fill-white" /> Wznów</> : <><Pause size={18} className="fill-white" /> Pauza</>}
            </button>
          </>
        ) : (
          <>
            {preview ? (
              <button type="button" onClick={onClose} className={`${primary} bg-white text-black`}>Zamknij podgląd</button>
            ) : !isDone ? (
              <button type="button" onClick={onMark} className={`${primary} bg-white text-black`}><CheckCircle2 size={19} /> Zrobione</button>
            ) : hasNext ? (
              <button type="button" onClick={onNext} className={`${primary} bg-white text-black`}>Następne ćwiczenie</button>
            ) : (
              <button type="button" onClick={onClose} className={`${primary} bg-white text-black`}>Wróć do programu</button>
            )}
            <button type="button" onClick={start} className={secondary}>Powtórz</button>
          </>
        )}
      </div>
    </div>
  )
}
