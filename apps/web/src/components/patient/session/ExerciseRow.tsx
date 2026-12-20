"use client"

import { Check, ChevronRight } from "lucide-react"
import { ExerciseThumb } from "./ExerciseThumb"
import { exOf, formatParams, type ExerciseItem } from "./model"

/** One line of the routine: 66×46 thumbnail, name, prescription, and a
 * green check once done today. */
export function ExerciseRow({
  item,
  count = 1,
  done,
  onClick,
  label,
}: {
  item: ExerciseItem
  count?: number
  done: boolean
  onClick: () => void
  /** Overrides the prescription line (e.g. "Następne"). */
  label?: string
}) {
  const ex = exOf(item)
  const params = formatParams(item)
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full flex items-center gap-3.5 py-[11px] text-left active:opacity-70 transition-opacity"
    >
      <span className="relative w-[66px] h-[46px] rounded-[7px] overflow-hidden bg-[#1A1A1A] shrink-0">
        <ExerciseThumb ex={ex} iconSize={17} />
        {done ? <span className="absolute inset-0 bg-black/45" /> : null}
      </span>
      <span className="flex-1 min-w-0">
        <span
          className={`block text-[14.5px] leading-[19px] font-medium line-clamp-2 ${done ? "text-white/55" : "text-white"}`}
        >
          {ex?.name ?? "Ćwiczenie"}
        </span>
        {label || params ? (
          <span className="block text-[12.5px] text-[#888] mt-0.5 tabular-nums">{label ?? params}</span>
        ) : null}
      </span>
      {count > 1 ? (
        <span className="rounded-full bg-[#242424] px-[9px] py-[3px] text-[12px] font-semibold text-[#888] shrink-0">
          ×{count}
        </span>
      ) : null}
      {done ? (
        <span className="w-[22px] h-[22px] rounded-full bg-[#4ADE80] flex items-center justify-center shrink-0" aria-label="Zrobione">
          <Check size={13} strokeWidth={3} className="text-black" />
        </span>
      ) : (
        <ChevronRight size={15} className="text-[#666] shrink-0" />
      )}
    </button>
  )
}
