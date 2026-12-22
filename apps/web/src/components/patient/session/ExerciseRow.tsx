"use client"

import Link from "next/link"
import { Check } from "lucide-react"
import { ExerciseThumb } from "./ExerciseThumb"
import { exOf, formatParams, type ExerciseItem } from "./model"

/** Jeden wiersz planu: kadr, nazwa i dawka po prawej; po wykonaniu zielony znaczek zamiast dawki. */
export function ExerciseRow({
  item,
  count = 1,
  done,
  onClick,
  href,
}: {
  item: ExerciseItem
  count?: number
  done: boolean
  onClick?: () => void
  /** Wiersz jako link (ekran startowy). */
  href?: string
}) {
  const ex = exOf(item)
  const params = formatParams(item)
  const cls = "flex w-full items-center gap-4 py-3 text-left transition-opacity active:opacity-60"
  const body = (
    <>
      <span className="relative h-[56px] w-[84px] shrink-0 overflow-hidden rounded-[12px] bg-gray-100">
        <ExerciseThumb ex={ex} iconSize={18} />
        {done ? <span className="absolute inset-0 bg-white/50" /> : null}
      </span>
      <span className={`min-w-0 flex-1 text-[16px] font-medium leading-[21px] line-clamp-3 ${done ? "text-gray-500" : "text-gray-900"}`}>
        {ex?.name ?? "Ćwiczenie"}
        {count > 1 ? <span className="text-gray-500"> ({count} razy)</span> : null}
      </span>
      {done ? (
        <span className="flex shrink-0 items-center gap-1.5 text-[14px] font-medium text-emerald-700">
          <Check size={16} strokeWidth={2.8} aria-hidden /> Zrobione
        </span>
      ) : params ? (
        <span className="shrink-0 whitespace-nowrap text-[15px] tabular-nums text-gray-600">{params}</span>
      ) : null}
    </>
  )
  if (href) return <Link href={href} prefetch={false} onClick={onClick} className={cls}>{body}</Link>
  return <button type="button" onClick={onClick} className={cls}>{body}</button>
}
