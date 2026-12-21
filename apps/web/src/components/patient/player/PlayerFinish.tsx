"use client"

import type { ReactNode } from "react"
import { Check, X } from "lucide-react"
import { Backdrop } from "./Backdrop"
import { PrimaryPill } from "./Sheet"
import { P } from "./theme"

/** Session summary, in the spirit of Fizjofy's session-complete screen:
 * badge, headline, a couple of stat pills, then one way out. */
export function PlayerFinish({
  doneCount,
  total,
  minutes,
  pain,
  onClose,
  extra,
  children,
}: {
  doneCount: number
  total: number
  minutes: number
  /** Pain rated at the end, once the patient has answered. */
  pain: number | null
  onClose: () => void
  /** Optional block under the main button (e.g. „Za ciężko albo boli?”). */
  extra?: ReactNode
  /** The pain sheet, layered on top. */
  children?: ReactNode
}) {
  const all = doneCount >= total
  const step = "animate-in fade-in slide-in-from-bottom-4 duration-500 ease-out fill-mode-both"
  return (
    <div className="fixed inset-0 z-[60] text-white flex flex-col" style={{ background: P.bgWarm }}>
      <Backdrop grid={0.05} glow={0.08} />

      <button
        type="button"
        onClick={onClose}
        aria-label="Zamknij"
        className="absolute right-5 z-10 w-[34px] h-[34px] rounded-full bg-white/10 flex items-center justify-center active:opacity-70"
        style={{ top: "max(12px, env(safe-area-inset-top))" }}
      >
        <X size={15} strokeWidth={2.4} />
      </button>

      <div className="relative flex-1 overflow-y-auto flex flex-col items-center justify-center px-8 py-16 text-center">
        <div className="relative flex items-center justify-center">
          <span className="pl-ring absolute w-16 h-16 rounded-full border-2" style={{ borderColor: P.accent }} />
          <span className="pl-ring absolute w-16 h-16 rounded-full border" style={{ borderColor: P.accent, animationDelay: ".3s" }} />
          <div className="pl-logo-in relative w-16 h-16 rounded-full flex items-center justify-center" style={{ background: P.accent }}>
            <Check size={28} strokeWidth={3} className="text-white" />
          </div>
        </div>

        <div className={`${step} delay-200 mt-7`}>
          <h1 className="text-[26px] font-semibold tracking-[-0.025em]">{all ? "Mocna sesja!" : "Dobra robota!"}</h1>
          <p className="mt-2.5 text-[16px]" style={{ color: P.text2 }}>
            {all ? "Tak wygląda prawdziwy progres." : "Każda sesja się liczy."}
          </p>
        </div>

        <div className={`${step} delay-[400ms] w-full max-w-sm mt-8 space-y-3`}>
          <StatPill label="Ukończone ćwiczenia">
            {doneCount} <span style={{ color: P.text2 }}>z {total}</span>
          </StatPill>
          <StatPill label="Czas treningu">{minutes < 1 ? "< 1 min" : `${minutes} min`}</StatPill>
          {pain !== null && <StatPill label="Ból po treningu">{pain}/10</StatPill>}
        </div>

        <div className={`${step} delay-[600ms] w-full max-w-sm mt-10`}>
          <PrimaryPill onClick={onClose}>Wróć do programu</PrimaryPill>
        </div>
        {extra && <div className={`${step} delay-[700ms] w-full max-w-sm mt-4`}>{extra}</div>}
      </div>

      <div
        className={`${step} delay-[900ms] pointer-events-none absolute inset-x-0 flex items-center justify-center gap-2 opacity-70`}
        style={{ bottom: "max(20px, env(safe-area-inset-bottom))" }}
        aria-hidden
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo-white.png" alt="" className="pl-float h-6 w-6" />
        <span className="font-brand text-[13px] font-semibold text-white">Para Leczy</span>
      </div>

      {children}
    </div>
  )
}

function StatPill({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between rounded-full py-4 px-[22px]" style={{ background: P.card }}>
      <span className="text-[15px] font-medium" style={{ color: P.text2 }}>{label}</span>
      <span className="text-[16px] font-semibold tabular-nums">{children}</span>
    </div>
  )
}
