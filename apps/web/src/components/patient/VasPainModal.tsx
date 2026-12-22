"use client"

import { useState } from "react"
import { X } from "lucide-react"

export interface VasModalProps {
  onSubmit: (pain: number | null) => void
  title?: string
  text?: string
  skipLabel?: string
  /** Zamknięcie bez zapisywania czegokolwiek. */
  onCancel?: () => void
  busy?: boolean
}

const COLORS = ["#22c55e", "#4ade80", "#86efac", "#bef264", "#fde047", "#fbbf24", "#fb923c", "#f97316", "#ef4444", "#dc2626", "#b91c1c"]

function labelFor(v: number) {
  if (v === 0) return "Brak bólu"
  if (v <= 3) return "Lekki ból"
  if (v <= 6) return "Umiarkowany ból"
  if (v <= 9) return "Silny ból"
  return "Najsilniejszy ból"
}

/** Pain rating (VAS 0–10) after a session, as a bottom sheet. */
export function VasPainModal({
  onSubmit,
  title = "Jak się czujesz po treningu?",
  text = "Oceń ogólny poziom bólu: 0 to brak bólu, 10 to najsilniejszy, jaki możesz sobie wyobrazić.",
  skipLabel = "Pomiń",
  onCancel,
  busy = false,
}: VasModalProps) {
  const [pain, setPain] = useState<number | null>(null)

  return (
    <div className="fixed inset-0 z-[70] flex flex-col justify-end sm:justify-center sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label="Ocena bólu">
      <div onClick={busy ? undefined : onCancel} className="absolute inset-0 bg-gray-900/50 animate-in fade-in duration-200" />
      <div
        className="relative w-full sm:max-w-md bg-white text-gray-900 rounded-t-[28px] sm:rounded-[28px] px-6 pt-2.5 animate-in slide-in-from-bottom duration-300 ease-out"
        style={{ paddingBottom: "max(20px, env(safe-area-inset-bottom))" }}
      >
        <div className="mx-auto mb-5 w-[38px] h-1 rounded-full bg-gray-200 sm:hidden" />
        <div className="flex items-start justify-between gap-3 sm:pt-4">
          <h3 className="text-[24px] font-semibold leading-tight">{title}</h3>
          {onCancel ? (
            <button type="button" onClick={onCancel} disabled={busy} aria-label="Zamknij bez zapisywania" className="-mr-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full hover:bg-gray-100">
              <X size={18} />
            </button>
          ) : null}
        </div>
        <p className="mt-2 text-[16px] leading-[23px] text-gray-600">
          {text}
        </p>

        <div className="mt-5 h-[64px] flex items-end gap-3">
          {pain === null ? (
            <p className="text-[16px] pb-1.5 text-gray-600">Wybierz wartość poniżej</p>
          ) : (
            <>
              <span className="font-brand text-[56px] font-semibold leading-[0.9] tabular-nums tracking-[-0.04em]">{pain}</span>
              <span className="pb-1.5 text-[17px] font-semibold">{labelFor(pain)}</span>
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
                  background: on ? c : "#ECEDF1",
                  color: on && i >= 9 ? "#FFFFFF" : "#1A1A2E",
                  transform: on ? "translateY(-3px)" : undefined,
                }}
              >
                {i}
              </button>
            )
          })}
        </div>
        <div className="mt-2.5 h-1 rounded-full" style={{ background: `linear-gradient(to right, ${COLORS.join(", ")})`, opacity: 0.55 }} />
        <div className="mt-2 flex justify-between text-[14px] text-gray-600">
          <span>Brak bólu</span>
          <span>Najsilniejszy</span>
        </div>

        <div className="mt-6">
          <button
            type="button"
            disabled={pain === null || busy}
            onClick={() => pain !== null && onSubmit(pain)}
            className="h-14 w-full rounded-full bg-navy-500 text-[17px] font-semibold text-white transition-colors hover:bg-navy-600 disabled:opacity-40"
          >
            {busy ? "Zapisywanie…" : "Zapisz"}
          </button>
          <button type="button" disabled={busy} onClick={() => onSubmit(null)} className="mt-1 h-12 w-full rounded-full text-[16px] font-medium text-gray-700 hover:bg-gray-50">
            {skipLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
