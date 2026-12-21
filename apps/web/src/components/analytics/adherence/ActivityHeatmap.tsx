"use client"

import { useState } from "react"
import type { DayCell } from "@/lib/analytics/adherence"
import { ADHERENCE_RAMP, MISSED_FILL, NAVY, NO_PLAN_FILL, formatDay, formatPct, formatUnits, rampColor } from "./format"

const ROW_LABELS = ["Pn", "", "Śr", "", "Pt", "", "Nd"]
const CELL = 14
const GAP = 3

type CellStyle = { background: string; boxShadow?: string; opacity?: number }

function cellStyle(c: DayCell): CellStyle {
  if (c.isFuture) return { background: "transparent", boxShadow: "inset 0 0 0 1px #252a40" }
  const todayRing = c.isToday ? ", 0 0 0 1.5px #f3f4f9" : ""
  if (c.pct !== null) {
    const bg = c.pct === 0 ? MISSED_FILL : rampColor(c.pct)
    return { background: bg, boxShadow: todayRing ? todayRing.slice(2) : undefined }
  }
  if (c.logs > 0) {
    // Aktywność bez planu (np. po terminie programu)
    return { background: "transparent", boxShadow: `inset 0 0 0 2px ${NAVY}${todayRing}` }
  }
  // Brak planu albo dziś jeszcze bez aktywności
  return { background: NO_PLAN_FILL, boxShadow: `inset 0 0 0 1px #2c314a${todayRing}` }
}

function describe(c: DayCell): string {
  const date = formatDay(c.date, { weekday: "long", day: "numeric", month: "long" })
  if (c.isFuture) return `${date}: przyszłość`
  const parts = [date]
  if (c.planned > 0) {
    if (c.pct !== null) parts.push(`${formatPct(c.pct)} sesji (${formatUnits(c.done)} ćwiczeń)`)
    else parts.push(`zaplanowano ${c.planned}, dzień jeszcze trwa`)
  } else {
    parts.push("brak planu")
  }
  if (c.logs > 0) parts.push(`${c.logs} ${c.logs === 1 ? "zapis" : "zapisów"} ćwiczeń`)
  if (c.offPlanLogs > 0) parts.push(`w tym ${c.offPlanLogs} poza planem`)
  return parts.join(" · ")
}

export function ActivityHeatmap({ days }: { days: DayCell[] }) {
  const [hover, setHover] = useState<DayCell | null>(null)
  const weeks: DayCell[][] = []
  for (let i = 0; i < days.length; i += 7) weeks.push(days.slice(i, i + 7))

  // Etykiety miesięcy: nad pierwszym tygodniem, w którym zaczyna się miesiąc
  const monthLabels = weeks.map((w, i) => {
    const first = w[0].date
    const prev = i > 0 ? weeks[i - 1][0].date : null
    const month = first.slice(5, 7)
    // Pierwszy tydzień podpisujemy tylko, gdy następny jest z tego samego miesiąca (inaczej etykiety nachodzą)
    const show = i === 0 ? weeks[1]?.[0].date.slice(5, 7) === month : month !== prev?.slice(5, 7)
    if (show) return formatDay(first, { month: "short" }).replace(".", "")
    return ""
  })

  return (
    <div>
      <p className="text-xs text-gray-400 mb-2">Kalendarz aktywności — ostatnie {weeks.length} tygodni</p>
      <div className="inline-flex gap-1.5">
        <div className="flex flex-col pt-4" style={{ gap: GAP }} aria-hidden>
          {ROW_LABELS.map((l, i) => (
            <span key={i} className="text-[10px] text-gray-400 leading-none flex items-center" style={{ height: CELL }}>
              {l}
            </span>
          ))}
        </div>
        <div>
          <div className="flex text-[10px] text-gray-400 h-4" style={{ gap: GAP }} aria-hidden>
            {monthLabels.map((m, i) => (
              <span key={i} style={{ width: CELL }} className="whitespace-nowrap overflow-visible">
                {m}
              </span>
            ))}
          </div>
          <div className="flex" style={{ gap: GAP }} role="grid" aria-label="Kalendarz aktywności" onMouseLeave={() => setHover(null)}>
            {weeks.map((w) => (
              <div key={w[0].date} className="flex flex-col" style={{ gap: GAP }} role="row">
                {w.map((c) => (
                  <div
                    key={c.date}
                    role="gridcell"
                    tabIndex={c.isFuture ? -1 : 0}
                    aria-label={describe(c)}
                    title={describe(c)}
                    onMouseEnter={() => setHover(c)}
                    onFocus={() => setHover(c)}
                    onBlur={() => setHover(null)}
                    className="rounded-[3px] outline-none focus-visible:ring-2 focus-visible:ring-navy-500"
                    style={{ width: CELL, height: CELL, ...cellStyle(c) }}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>

      <p className="text-[11px] text-gray-600 mt-2 min-h-[2.5em] max-w-[19rem]" aria-live="polite">
        {hover ? describe(hover) : <span className="text-gray-400">Najedź na dzień, aby zobaczyć szczegóły.</span>}
      </p>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-[10px] text-gray-500 max-w-[19rem]">
        <span className="inline-flex items-center gap-1">
          <span className="inline-block rounded-[2px]" style={{ width: 10, height: 10, background: NO_PLAN_FILL, boxShadow: "inset 0 0 0 1px #2c314a" }} />
          brak planu
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="inline-block rounded-[2px]" style={{ width: 10, height: 10, background: MISSED_FILL }} />
          0%
        </span>
        <span className="inline-flex items-center gap-1">
          {ADHERENCE_RAMP.map((c) => (
            <span key={c} className="inline-block rounded-[2px]" style={{ width: 10, height: 10, background: c }} />
          ))}
          <span className="ml-0.5">1% → 100%</span>
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="inline-block rounded-[2px]" style={{ width: 10, height: 10, background: "transparent", boxShadow: `inset 0 0 0 2px ${NAVY}` }} />
          poza planem
        </span>
      </div>
    </div>
  )
}
