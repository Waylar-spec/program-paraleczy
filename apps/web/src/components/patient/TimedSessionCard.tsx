"use client"

import { useEffect, useState } from "react"
import { Pause, Play, RotateCcw } from "lucide-react"

const HEX: Record<string, string> = {
  emerald: "#10b981",
  sky: "#0ea5e9",
  orange: "#f97316",
  violet: "#8b5cf6",
}

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`

/** Kroki aktywności lub porady oraz (gdy ma czas) timer. Czas liczony jest
 * z godziny zakończenia, więc nie gubi się po zablokowaniu telefonu. */
export function TimedSessionCard({ steps, howTo, color, seconds }: {
  steps?: string[] | null
  howTo?: string | null
  color?: string
  /** 0 = porada bez timera. */
  seconds: number
}) {
  const hex = HEX[color ?? "sky"] ?? HEX.sky
  const [endsAt, setEndsAt] = useState<number | null>(null)
  const [left, setLeft] = useState(seconds)

  useEffect(() => {
    if (endsAt === null) return
    const sync = () => {
      const s = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000))
      setLeft(s)
      if (s === 0) setEndsAt(null)
    }
    const id = setInterval(sync, 500)
    document.addEventListener("visibilitychange", sync)
    return () => { clearInterval(id); document.removeEventListener("visibilitychange", sync) }
  }, [endsAt])

  const running = endsAt !== null
  const finished = seconds > 0 && left === 0
  const toggle = () => (running ? setEndsAt(null) : setEndsAt(Date.now() + (finished ? seconds : left) * 1000))
  const reset = () => { setEndsAt(null); setLeft(seconds) }
  const R = 2 * Math.PI * 45

  if (!seconds && !steps?.length && !howTo) return null

  return (
    <div className="space-y-7">
      {seconds > 0 ? (
        <div className="flex items-center gap-5 rounded-[18px] bg-[#171a2b] p-5">
          <div className="relative h-[104px] w-[104px] shrink-0">
            <svg className="h-full w-full -rotate-90" viewBox="0 0 100 100" aria-hidden>
              <circle cx="50" cy="50" r="45" fill="none" stroke="rgba(255,255,255,.1)" strokeWidth="6" />
              <circle
                cx="50" cy="50" r="45" fill="none" stroke={hex} strokeWidth="6" strokeLinecap="round"
                strokeDasharray={R} strokeDashoffset={R * (left / seconds)}
                style={{ transition: running ? "stroke-dashoffset .5s linear" : "none" }}
              />
            </svg>
            <span className="absolute inset-0 flex items-center justify-center text-[23px] font-semibold tabular-nums text-white">
              {finished ? "✓" : fmt(left)}
            </span>
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[14px] leading-[20px] text-white/70">
              {finished ? "Czas minął. Dobra robota!" : running ? "Możesz schować telefon, czas liczy się dalej." : "Timer pomoże Ci pilnować czasu."}
            </p>
            <div className="mt-3 flex items-center gap-2">
              <button
                type="button"
                onClick={toggle}
                className="flex h-[42px] items-center gap-2 rounded-full bg-white px-5 text-[14px] font-semibold text-black transition-opacity active:opacity-80"
              >
                {running ? <><Pause size={15} className="fill-black" /> Pauza</> : <><Play size={15} className="fill-black" /> {finished ? "Od nowa" : left < seconds ? "Wznów" : "Start"}</>}
              </button>
              {left < seconds && !finished ? (
                <button type="button" onClick={reset} aria-label="Zacznij od nowa" className="flex h-[42px] w-[42px] items-center justify-center rounded-full bg-white/10 text-white/80">
                  <RotateCcw size={16} />
                </button>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}

      {steps?.length ? (
        <ol className="space-y-3.5">
          {steps.map((step, i) => (
            <li key={i} className="flex items-start gap-3">
              <span className="mt-px flex h-[24px] w-[24px] shrink-0 items-center justify-center rounded-full text-[12px] font-semibold tabular-nums text-white" style={{ backgroundColor: `${hex}59` }}>
                {i + 1}
              </span>
              <p className="flex-1 text-[15px] leading-[23px] text-[#d4d4d4]">{step}</p>
            </li>
          ))}
        </ol>
      ) : howTo ? (
        <p className="whitespace-pre-line text-[15px] leading-[23px] text-[#d4d4d4]">{howTo}</p>
      ) : null}
    </div>
  )
}
