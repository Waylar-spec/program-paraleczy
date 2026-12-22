"use client"
/* eslint-disable @next/next/no-img-element -- trzy nałożone warstwy logo z public/, bez optymalizacji */

// Wspólna część oddechówki: rytm, obliczenia i logo, które oddycha.
// Używa jej osobny ekran (BreathingPlayer) i prowadzony trening (BreathStage).

import type { BreathKind } from "./breathSound"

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

export const DEFAULT_CONFIG: BreathingConfig = {
  pattern: "coherence",
  sessionDuration: 300,
  color: "emerald",
  phases: [
    { label: "Wdech", cue: "nosem", duration: 5.5 },
    { label: "Wydech", cue: "nosem", duration: 5.5 },
  ],
}

export const COLOR: Record<BreathingConfig["color"], string> = {
  emerald: "#10b981",
  navy: "#2d6ae0",
  purple: "#8b5cf6",
  amber: "#d98a06",
}

const SOUND_KEY = "pl-oddech-dzwiek"
export function breathSoundPref() {
  try { return localStorage.getItem(SOUND_KEY) !== "0" } catch { return true }
}
export function saveBreathSoundPref(on: boolean) {
  try { localStorage.setItem(SOUND_KEY, on ? "1" : "0") } catch { /* tylko preferencja */ }
}

export function kindOf(label: string): BreathKind {
  const l = label.toLowerCase()
  if (l.includes("wydech")) return "out"
  if (l.includes("wdech")) return "in"
  return "hold"
}

/** Program może skrócić lub wydłużyć sesję; całość kończy się pełnym wydechem. */
export function planOf(config: BreathingConfig, programSeconds: number | null) {
  const cycle = config.phases.reduce((s, p) => s + p.duration, 0) || 1
  const seconds = programSeconds && programSeconds > 0 ? programSeconds : config.sessionDuration || 0
  const cycles = seconds > 0 ? Math.max(1, Math.round(seconds / cycle)) : config.sessionCycles ?? 4
  return { cycle, cycles, total: cycles * cycle }
}

export function momentAt(elapsed: number, phases: BreathingPhase[], cycle: number) {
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
export function opennessAt(phases: BreathingPhase[], index: number, inPhase: number): number {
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

/** Wygląd sterowany zmienną CSS --o (0–1), ustawianą co klatkę. */
export function BreathingLogo({ hex, orbRef, size = "h-[min(76vw,38vh,320px)] w-[min(76vw,38vh,320px)]" }: {
  hex: string
  orbRef: React.RefObject<HTMLDivElement | null>
  /** Klasy z wysokością i szerokością. */
  size?: string
}) {
  const layer = "absolute inset-0 h-full w-full select-none"
  return (
    <div
      ref={orbRef}
      aria-hidden
      className={`pl-oddech relative flex shrink-0 items-center justify-center ${size}`}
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
    </div>
  )
}
