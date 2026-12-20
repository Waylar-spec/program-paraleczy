"use client"

import { useEffect, type ReactNode } from "react"
import { X } from "lucide-react"
import { P } from "./theme"

/** Dark bottom sheet in the Fizjofy style. Sits inside the player (absolute),
 * so it never escapes the player's stacking context. */
export function Sheet({
  onClose,
  children,
  grabber = true,
  label,
  bg = P.sheet,
  radius = 28,
}: {
  onClose: () => void
  children: ReactNode
  grabber?: boolean
  label: string
  bg?: string
  radius?: number
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose() }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [onClose])

  return (
    <div className="absolute inset-0 z-[80] flex flex-col justify-end" role="dialog" aria-modal="true" aria-label={label}>
      <button
        type="button"
        aria-label="Zamknij"
        onClick={onClose}
        className="absolute inset-0 bg-black/[0.68] animate-in fade-in duration-200 cursor-default"
      />
      <div
        className="relative w-full max-w-lg mx-auto max-h-[92%] overflow-y-auto overscroll-contain animate-in slide-in-from-bottom duration-300 ease-out"
        style={{
          background: bg,
          borderTopLeftRadius: radius,
          borderTopRightRadius: radius,
          paddingBottom: "max(24px, env(safe-area-inset-bottom))",
        }}
      >
        {grabber && <div className="mx-auto mt-2.5 mb-1 w-[38px] h-1 rounded-full" style={{ background: P.chip }} />}
        {children}
      </div>
    </div>
  )
}

export function SheetClose({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Zamknij"
      className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 active:opacity-70"
      style={{ background: P.card }}
    >
      <X size={14} strokeWidth={2.4} />
    </button>
  )
}

/** White primary pill and the quieter text actions under it. */
export function PrimaryPill({ children, onClick, disabled }: { children: ReactNode; onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="w-full h-[54px] rounded-full bg-white text-[#0b0b0c] text-[15.5px] font-semibold flex items-center justify-center gap-2 transition active:scale-[0.98] disabled:opacity-35 disabled:active:scale-100"
    >
      {children}
    </button>
  )
}

export function GhostAction({ children, onClick, muted }: { children: ReactNode; onClick: () => void; muted?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full h-12 rounded-full text-[15px] font-semibold flex items-center justify-center active:bg-white/5"
      style={{ color: muted ? P.text2 : "#fff" }}
    >
      {children}
    </button>
  )
}
