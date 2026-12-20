"use client"

import { useState } from "react"
import { GhostAction, PrimaryPill } from "./player/Sheet"
import { P } from "./player/theme"

export interface VasModalProps {
  onSubmit: (pain: number | null) => void
}

const COLORS = ["#22c55e", "#4ade80", "#86efac", "#bef264", "#fde047", "#fbbf24", "#fb923c", "#f97316", "#ef4444", "#dc2626", "#b91c1c"]

function labelFor(v: number) {
  if (v === 0) return "Brak bólu"
  if (v <= 3) return "Lekki ból"
  if (v <= 6) return "Umiarkowany ból"
  if (v <= 9) return "Silny ból"
  return "Najsilniejszy ból"
}

/** Pain rating (VAS 0–10) after a session, as a dark bottom sheet. */
export function VasPainModal({ onSubmit }: VasModalProps) {
  const [pain, setPain] = useState<number | null>(null)

  return (
    <div className="fixed inset-0 z-[70] flex flex-col justify-end sm:justify-center sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label="Ocena bólu">
      <div className="absolute inset-0 bg-black/[0.68] animate-in fade-in duration-200" />
      <div
        className="relative w-full sm:max-w-md text-white rounded-t-[28px] sm:rounded-[28px] px-6 pt-2.5 animate-in slide-in-from-bottom duration-300 ease-out"
        style={{ background: P.sheet, paddingBottom: "max(20px, env(safe-area-inset-bottom))" }}
      >
        <div className="mx-auto mb-5 w-[38px] h-1 rounded-full sm:hidden" style={{ background: P.chip }} />
        <h3 className="text-[22px] font-semibold tracking-[-0.03em] leading-tight sm:pt-4">Jak się czujesz po treningu?</h3>
        <p className="mt-2 text-[14.5px] leading-[1.45]" style={{ color: P.text2 }}>
          Oceń ogólny poziom bólu: 0 to brak bólu, 10 to najsilniejszy, jaki możesz sobie wyobrazić.
        </p>

        <div className="mt-5 h-[64px] flex items-end gap-3">
          {pain === null ? (
            <p className="text-[14px] pb-1.5" style={{ color: P.text3 }}>Wybierz wartość poniżej</p>
          ) : (
            <>
              <span className="text-[56px] font-semibold leading-[0.9] tabular-nums tracking-[-0.04em]" style={{ color: COLORS[pain] }}>{pain}</span>
              <span className="pb-1.5 text-[15px] font-semibold">{labelFor(pain)}</span>
            </>
          )}
        </div>

        <div className="mt-4 grid grid-cols-11 gap-[5px]" role="radiogroup" aria-label="Poziom bólu od 0 do 10">
          {COLORS.map((c, i) => {
            const on = pain === i
            return (
              <button
                key={i}
                type="button"
                role="radio"
                aria-checked={on}
                aria-label={`${i} – ${labelFor(i)}`}
                onClick={() => setPain(i)}
                className="aspect-[3/4] rounded-[10px] text-[14px] font-semibold tabular-nums transition-all duration-150 active:scale-95"
                style={{
                  background: on ? c : P.chip,
                  color: on ? "#0b0b0c" : "rgba(255,255,255,0.75)",
                  transform: on ? "translateY(-3px)" : undefined,
                  boxShadow: on ? `0 6px 18px ${c}55` : undefined,
                }}
              >
                {i}
              </button>
            )
          })}
        </div>
        <div className="mt-2.5 h-1 rounded-full" style={{ background: `linear-gradient(to right, ${COLORS.join(", ")})`, opacity: 0.55 }} />
        <div className="mt-2 flex justify-between text-[11.5px]" style={{ color: P.text2 }}>
          <span>Brak bólu</span>
          <span>Najsilniejszy</span>
        </div>

        <div className="mt-6">
          <PrimaryPill onClick={() => pain !== null && onSubmit(pain)} disabled={pain === null}>
            Zapisz
          </PrimaryPill>
          <div className="mt-1">
            <GhostAction muted onClick={() => onSubmit(null)}>Pomiń</GhostAction>
          </div>
        </div>
      </div>
    </div>
  )
}
