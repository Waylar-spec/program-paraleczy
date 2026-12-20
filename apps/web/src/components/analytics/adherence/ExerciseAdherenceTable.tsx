"use client"

import { useState } from "react"
import { AlertTriangle, TrendingDown, CircleSlash } from "lucide-react"
import type { ExerciseFlag, ExerciseStat } from "@/lib/analytics/adherence"
import { NAVY, formatDateTime, formatPct, formatUnits, painTextClass, pctTextClass } from "./format"

const COLLAPSED = 8

const FLAG_META: Record<ExerciseFlag, { label: string; className: string; Icon: typeof AlertTriangle }> = {
  never: { label: "nigdy nie wykonane", className: "bg-red-50 text-red-600", Icon: CircleSlash },
  low: { label: "rzadko", className: "bg-yellow-50 text-yellow-700", Icon: AlertTriangle },
  dropped: { label: "spadek (14 dni)", className: "bg-orange-50 text-orange-700", Icon: TrendingDown },
  pain: { label: "wysoki ból", className: "bg-red-50 text-red-600", Icon: AlertTriangle },
}

export function ExerciseAdherenceTable({ exercises, showProgram }: { exercises: ExerciseStat[]; showProgram: boolean }) {
  const [expanded, setExpanded] = useState(false)
  if (exercises.length === 0) {
    return <p className="text-sm text-gray-400 text-center py-4">Brak ćwiczeń w programie</p>
  }
  const rows = expanded ? exercises : exercises.slice(0, COLLAPSED)

  return (
    <div>
      <p className="text-xs text-gray-400 mb-2">Ćwiczenia — od najsłabiej wykonywanych</p>
      <div className="overflow-x-auto -mx-1">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-[11px] text-gray-500 text-left border-b border-gray-100">
              <th className="font-medium py-1.5 px-1">Ćwiczenie</th>
              <th className="font-medium py-1.5 px-1 text-right whitespace-nowrap">Wykonano</th>
              <th className="font-medium py-1.5 px-1 whitespace-nowrap w-[120px]">% planu</th>
              <th className="font-medium py-1.5 px-1 text-right whitespace-nowrap" title="Średni ból po ćwiczeniu (0–10)">
                Śr. ból po
              </th>
              <th className="font-medium py-1.5 px-1 text-right whitespace-nowrap">Ostatnio</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((e) => (
              <tr key={e.itemId} className="border-b border-gray-50 align-top">
                <td className="py-2 px-1 min-w-0">
                  <p className="text-gray-900 leading-snug">{e.name}</p>
                  <div className="flex flex-wrap items-center gap-1 mt-0.5">
                    {e.prescription && <span className="text-[11px] text-gray-400">{e.prescription}</span>}
                    {showProgram && (
                      <span className="text-[10px] px-1.5 py-px rounded bg-gray-100 text-gray-500 truncate max-w-[160px]">
                        {e.programName}
                      </span>
                    )}
                    {e.flags.map((f) => {
                      const m = FLAG_META[f]
                      return (
                        <span key={f} className={`inline-flex items-center gap-0.5 text-[10px] px-1.5 py-px rounded ${m.className}`}>
                          <m.Icon size={10} aria-hidden />
                          {m.label}
                        </span>
                      )
                    })}
                  </div>
                </td>
                <td className="py-2 px-1 text-right tabular-nums text-gray-700 whitespace-nowrap">
                  {e.plannedDays > 0 ? (
                    <>
                      {formatUnits(e.doneDays)}
                      <span className="text-gray-400">/{e.plannedDays} dni</span>
                    </>
                  ) : (
                    <span className="text-gray-400">{e.logs > 0 ? `${e.logs}× poza planem` : "—"}</span>
                  )}
                </td>
                <td className="py-2 px-1">
                  <div className="flex items-center gap-2">
                    <div className="h-1.5 flex-1 rounded-full bg-gray-100 overflow-hidden min-w-[40px]">
                      {e.pct !== null && e.pct > 0 && (
                        <div className="h-full rounded-full" style={{ width: `${e.pct}%`, background: NAVY }} />
                      )}
                    </div>
                    <span className={`text-xs font-semibold tabular-nums w-9 text-right ${pctTextClass(e.pct)}`}>{formatPct(e.pct)}</span>
                  </div>
                  {e.pct14 !== null && e.pct !== null && e.pct14 !== e.pct && (
                    <p className="text-[10px] text-gray-400 mt-0.5">14 dni: {formatPct(e.pct14)}</p>
                  )}
                </td>
                <td className={`py-2 px-1 text-right tabular-nums whitespace-nowrap ${painTextClass(e.avgPainAfter)}`}>
                  {e.avgPainAfter !== null ? (
                    <span title={`${e.painReports} ocen bólu`}>
                      {formatUnits(e.avgPainAfter)}
                      <span className="text-gray-400 text-[11px]">/10</span>
                    </span>
                  ) : (
                    "—"
                  )}
                </td>
                <td className="py-2 px-1 text-right text-xs text-gray-500 whitespace-nowrap">
                  {e.lastDoneAt ? formatDateTime(e.lastDoneAt) : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {exercises.length > COLLAPSED && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="mt-2 text-xs text-navy-600 hover:underline"
        >
          {expanded ? "Zwiń" : `Pokaż wszystkie (${exercises.length})`}
        </button>
      )}
    </div>
  )
}
