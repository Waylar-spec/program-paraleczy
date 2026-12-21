"use client"

import { useState } from "react"
import type { WeekStat } from "@/lib/analytics/adherence"
import { NAVY, formatDay, formatPct, formatUnits, plural } from "./format"

const H = 140
const TOP = 8
const BOTTOM = 20
const LEFT = 30
const TARGET = 70

function weekLabel(w: WeekStat): string {
  return `${formatDay(w.weekStart)} – ${formatDay(w.weekEnd)}`
}

function describe(w: WeekStat): string {
  const parts = [weekLabel(w) + (w.isCurrent ? " (trwa)" : "")]
  parts.push(w.pct !== null ? `${formatPct(w.pct)} planu (${formatUnits(w.done)} z ${formatUnits(w.planned)} dni treningowych)` : "brak planu")
  parts.push(`${w.sessions} ${plural(w.sessions, "sesja", "sesje", "sesji")}, ${w.activeDays} ${plural(w.activeDays, "dzień", "dni", "dni")} aktywnych`)
  return parts.join(" · ")
}

export function WeeklyAdherenceChart({ weeks }: { weeks: WeekStat[] }) {
  const [hover, setHover] = useState<number | null>(null)
  const n = weeks.length
  const W = 420
  const plotW = W - LEFT - 4
  const slot = plotW / n
  const barW = Math.min(22, slot - 6)
  const plotH = H - TOP - BOTTOM
  const y = (pct: number) => TOP + plotH * (1 - pct / 100)

  return (
    <div className="min-w-0">
      <p className="text-xs text-gray-400 mb-2">Zaangażowanie tygodniowe</p>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-auto max-h-[180px]"
        role="img"
        aria-label="Zaangażowanie w kolejnych tygodniach"
        onMouseLeave={() => setHover(null)}
      >
        {[0, 50, 100].map((g) => (
          <g key={g}>
            <line x1={LEFT} x2={W - 4} y1={y(g)} y2={y(g)} stroke="#252a40" strokeWidth={1} />
            <text x={LEFT - 6} y={y(g) + 3} textAnchor="end" fontSize={10} fill="#9CA3AF">
              {g}%
            </text>
          </g>
        ))}
        <line x1={LEFT} x2={W - 4} y1={y(TARGET)} y2={y(TARGET)} stroke="#9CA3AF" strokeWidth={1} strokeDasharray="3 3" />
        <text x={W - 6} y={y(TARGET) - 3} textAnchor="end" fontSize={9} fill="#949ab2">
          cel {TARGET}%
        </text>

        {weeks.map((w, i) => {
          const cx = LEFT + slot * i + slot / 2
          const x = cx - barW / 2
          const active = hover === i
          const showLabel = i % 2 === (n - 1) % 2 // co drugi tydzień, zawsze bieżący
          return (
            <g key={w.weekStart}>
              {/* pole trafienia większe niż słupek */}
              <rect
                x={LEFT + slot * i}
                y={TOP}
                width={slot}
                height={plotH}
                fill={active ? "#252a40" : "transparent"}
                onMouseEnter={() => setHover(i)}
              >
                <title>{describe(w)}</title>
              </rect>
              {w.pct !== null && w.pct > 0 && (
                <path
                  d={roundedTopBar(x, y(w.pct), barW, y(0) - y(w.pct), 4)}
                  fill={NAVY}
                  fillOpacity={w.isCurrent ? 0.55 : 1}
                  pointerEvents="none"
                />
              )}
              {w.pct === 0 && (
                <line x1={x} x2={x + barW} y1={y(0) - 1} y2={y(0) - 1} stroke="#EF4444" strokeWidth={2} pointerEvents="none" />
              )}
              {w.pct === null && (
                <text x={cx} y={y(0) - 4} textAnchor="middle" fontSize={10} fill="#7b8099" pointerEvents="none">
                  –
                </text>
              )}
              {showLabel && (
                <text x={cx} y={H - 6} textAnchor="middle" fontSize={9} fill="#9CA3AF" pointerEvents="none">
                  {formatDay(w.weekStart, { day: "numeric", month: "numeric" })}
                </text>
              )}
            </g>
          )
        })}
      </svg>
      <p className="text-[11px] text-gray-600 min-h-[2.5em]" aria-live="polite">
        {hover !== null ? (
          describe(weeks[hover])
        ) : (
          <span className="text-gray-400">Najedź na tydzień. Jaśniejszy słupek = tydzień w toku, „–” = brak planu.</span>
        )}
      </p>
      <table className="sr-only">
        <caption>Zaangażowanie tygodniowe</caption>
        <thead>
          <tr>
            <th>Tydzień</th>
            <th>Zaangażowanie</th>
            <th>Sesje</th>
          </tr>
        </thead>
        <tbody>
          {weeks.map((w) => (
            <tr key={w.weekStart}>
              <td>{weekLabel(w)}</td>
              <td>{formatPct(w.pct)}</td>
              <td>{w.sessions}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** Słupek z zaokrągloną górą, płaski przy osi. */
function roundedTopBar(x: number, top: number, w: number, h: number, r: number): string {
  const rr = Math.min(r, w / 2, h)
  return `M${x},${top + h} V${top + rr} Q${x},${top} ${x + rr},${top} H${x + w - rr} Q${x + w},${top} ${x + w},${top + rr} V${top + h} Z`
}
