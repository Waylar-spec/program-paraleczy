"use client"

import { useEffect, useState } from "react"
import { CARD } from "./card"

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`

/** Kroki aktywności lub porady oraz (gdy ma czas) timer. Czas liczony jest
 * z godziny zakończenia, więc nie gubi się po zablokowaniu telefonu. */
export function TimedSessionCard({ steps, howTo, seconds }: {
  steps?: string[] | null
  howTo?: string | null
  /** 0 = porada bez timera. */
  seconds: number
}) {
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
        <div className="flex items-center gap-5 rounded-[24px] bg-white p-5">
          <div className="relative h-[104px] w-[104px] shrink-0">
            <svg className="h-full w-full -rotate-90" viewBox="0 0 100 100" aria-hidden>
              <circle cx="50" cy="50" r="45" fill="none" className="stroke-gray-200" strokeWidth="6" />
              <circle
                cx="50" cy="50" r="45" fill="none" className="stroke-navy-500" strokeWidth="6" strokeLinecap="round"
                strokeDasharray={R} strokeDashoffset={R * (left / seconds)}
                style={{ transition: running ? "stroke-dashoffset .5s linear" : "none" }}
              />
            </svg>
            <span className="absolute inset-0 flex items-center justify-center text-[23px] font-semibold tabular-nums text-gray-900">
              {finished ? "✓" : fmt(left)}
            </span>
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[16px] leading-[23px] text-gray-700">
              {finished ? "Czas minął. Dobra robota!" : running ? "Możesz schować telefon, czas liczy się dalej." : "Timer pomoże Ci pilnować czasu."}
            </p>
            <div className="mt-3 flex items-center gap-2">
              <button
                type="button"
                onClick={toggle}
                className="h-11 rounded-full bg-navy-500 px-6 text-[16px] font-semibold text-white transition-colors hover:bg-navy-600"
              >
                {running ? "Pauza" : finished ? "Od nowa" : left < seconds ? "Wznów" : "Start"}
              </button>
              {left < seconds && !finished ? (
                <button type="button" onClick={reset} className="h-11 rounded-full px-4 text-[16px] font-medium text-gray-700 hover:bg-gray-100">
                  Od nowa
                </button>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}

      {steps?.length ? (
        <ol className={`space-y-3.5 ${CARD}`}>
          {steps.map((step, i) => (
            <li key={i} className="flex items-start gap-3">
              <span className="w-6 shrink-0 font-brand text-[17px] font-semibold leading-[25px] tabular-nums text-navy-600">
                {i + 1}
              </span>
              <p className="flex-1 text-[16px] leading-[25px] text-gray-700">{step}</p>
            </li>
          ))}
        </ol>
      ) : howTo ? (
        <p className={`whitespace-pre-line text-[16px] leading-[25px] text-gray-700 ${CARD}`}>{howTo}</p>
      ) : null}
    </div>
  )
}
