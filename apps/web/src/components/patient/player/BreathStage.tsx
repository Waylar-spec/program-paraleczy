"use client"

// Oddech w prowadzonym treningu: w miejscu filmu stoi logo, które oddycha.
// Czas należy do treningu (elapsedRef), więc pauza i przewijanie działają jak zwykle.

import { useEffect, useRef, useState, type RefObject } from "react"
import type { BreathSound } from "./breathSound"
import { BreathingLogo, COLOR, kindOf, momentAt, opennessAt, planOf, type BreathingConfig } from "./breathing"

export function BreathStage({ config, programSeconds, ready, active, playing, soundOn, sound, elapsedRef, lastTickRef }: {
  config: BreathingConfig
  programSeconds: number | null
  /** Odliczanie przed pierwszym wdechem. */
  ready: boolean
  /** Trwa oddychanie (a nie odliczanie przed nim). */
  active: boolean
  playing: boolean
  soundOn: boolean
  sound: () => BreathSound
  /** Sekundy bieżącego kroku i chwila (performance.now), w której je zapisano. */
  elapsedRef: RefObject<number>
  lastTickRef: RefObject<number>
}) {
  const { phases } = config
  const { cycle, total } = planOf(config, programSeconds)
  const orbRef = useRef<HTMLDivElement | null>(null)
  const lastRef = useRef(0)
  const soundOnRef = useRef(soundOn)
  const [now, setNow] = useState({ index: 0, left: Math.ceil(phases[0].duration) })

  useEffect(() => {
    soundOnRef.current = soundOn
    if (active) sound().setOn(soundOn)
  }, [soundOn, active, sound])

  useEffect(() => {
    if (!active) return
    const orb = orbRef.current
    lastRef.current = 0
    return () => {
      sound().rest(lastRef.current >= total - 0.6)
      orb?.style.setProperty("--o", "0")
    }
  }, [active, total, sound])

  useEffect(() => {
    if (!active) return
    if (!playing) { sound().pause(); return }
    sound().start(soundOnRef.current)
    let frame = 0
    let phaseKey = ""
    let shown = ""
    const tick = () => {
      const t = Math.min(total, elapsedRef.current + Math.max(0, performance.now() - lastTickRef.current) / 1000)
      lastRef.current = t
      const m = momentAt(Math.min(t, total - 0.001), phases, cycle)
      const phase = phases[m.index]
      const key = `${m.round}/${m.index}`
      if (key !== phaseKey) {
        // Wznowienie w środku fazy nie powtarza dzwonka.
        sound().phase(kindOf(phase.label), phase.duration - m.inPhase, m.inPhase < 0.5)
        phaseKey = key
      }
      orbRef.current?.style.setProperty("--o", opennessAt(phases, m.index, m.inPhase).toFixed(4))
      const left = Math.max(1, Math.ceil(phase.duration - m.inPhase))
      if (`${m.index}/${left}` !== shown) { shown = `${m.index}/${left}`; setNow({ index: m.index, left }) }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [active, playing, phases, cycle, total, sound, elapsedRef, lastTickRef])

  const hex = COLOR[config.color] ?? COLOR.emerald
  const phase = phases[now.index]
  return (
    <div
      className="absolute inset-0 [container-type:size]"
      style={{ backgroundImage: `radial-gradient(80% 60% at 50% 40%, ${hex}2e, transparent 70%)` }}
    >
      <div className="flex h-full flex-col items-center justify-center text-center">
        <BreathingLogo hex={hex} orbRef={orbRef} size="h-[min(76cqw,62cqh,340px)] w-[min(76cqw,62cqh,340px)]" />
        <div className="mt-[2cqh] h-[88px] px-6">
          {active ? (
            <>
              <p className="text-[26px] font-semibold leading-none tracking-[-0.02em]" aria-live="polite">{phase.label}</p>
              <p className="mt-1.5 h-5 text-[15px] leading-5 text-white/65">{phase.cue}</p>
              <p className="mt-1 text-[30px] font-semibold leading-none tabular-nums" aria-hidden>{now.left}</p>
            </>
          ) : ready ? (
            <p className="mx-auto max-w-xs text-[16px] leading-[23px] text-white/75">Usiądź wygodnie i spokojnie wypuść powietrze.</p>
          ) : null}
        </div>
      </div>
    </div>
  )
}
