"use client"

import { ChevronRight } from "lucide-react"
import type { ProgramPhase, ProgramStat } from "@/lib/analytics/adherence"
import { formatDateTime, formatDay, formatPct, pctTextClass } from "./format"

const PHASE_META: Record<ProgramPhase, { label: string; className: string }> = {
  running: { label: "Trwa", className: "bg-navy-50 text-navy-600" },
  upcoming: { label: "Zaplanowany", className: "bg-blue-50 text-blue-600" },
  ended: { label: "Po terminie", className: "bg-gray-100 text-gray-500" },
}

export function ProgramAdherenceList({ programs, onSelect }: { programs: ProgramStat[]; onSelect: (id: string) => void }) {
  return (
    <div>
      <p className="text-xs text-gray-400 mb-2">Programy</p>
      <ul className="divide-y divide-gray-100 border border-gray-100 rounded-lg">
        {programs.map((p) => {
          const phase = PHASE_META[p.phase]
          return (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => onSelect(p.id)}
                className="w-full text-left flex items-center gap-3 px-3 py-2.5 hover:bg-gray-50 transition-colors"
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-gray-900 truncate">{p.name}</span>
                    <span className={`text-[10px] px-1.5 py-px rounded-full shrink-0 ${phase.className}`}>{phase.label}</span>
                  </div>
                  <p className="text-[11px] text-gray-400 mt-0.5">
                    {formatDay(p.startDate)}
                    {p.endDate ? ` – ${formatDay(p.endDate)}` : " – bezterminowo"} · {p.itemCount} ćw.
                    {p.lastActivityAt && <> · ostatnio {formatDateTime(p.lastActivityAt)}</>}
                    {p.offPlanLogs > 0 && <span className="text-navy-600"> · {p.offPlanLogs} poza planem</span>}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className={`text-sm font-semibold tabular-nums ${pctTextClass(p.pct)}`}>{formatPct(p.pct)}</p>
                  <p className="text-[10px] text-gray-400 tabular-nums">7 dni: {formatPct(p.pct7)}</p>
                </div>
                <ChevronRight size={14} className="text-gray-300 shrink-0" aria-hidden />
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
