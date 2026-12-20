import Link from "next/link"
import { CalendarClock } from "lucide-react"
import type { EndingProgram } from "@/lib/analytics/dashboard"
import { plural, shortDate } from "@/lib/analytics/alerts"
import { cn } from "@/lib/utils"

function left(n: number) {
  if (n === 0) return "dziś"
  if (n === 1) return "jutro"
  return `za ${n} ${plural(n, "dzień", "dni", "dni")}`
}

export function EndingPrograms({ programs, days }: { programs: EndingProgram[]; days: number }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200">
      <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
        <h2 className="font-semibold text-gray-900 flex items-center gap-2">
          <CalendarClock size={16} className="text-navy-500" aria-hidden />
          Kończące się programy
        </h2>
        <span className="text-xs text-gray-400">{days} dni</span>
      </div>
      {programs.length === 0 ? (
        <p className="text-sm text-gray-400 text-center py-8">Żaden program nie kończy się w ciągu {days} dni</p>
      ) : (
        <ul className="divide-y divide-gray-100">
          {programs.map((p) => (
            <li key={p.programId}>
              <Link
                href={`/pacjenci/${p.patientId}`}
                prefetch={false}
                className="flex items-center gap-3 px-4 py-2.5 hover:bg-gray-50/70 transition-colors"
              >
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium text-gray-900 truncate">{p.patientName}</div>
                  <div className="text-xs text-gray-500 truncate">
                    {p.programName}
                    {p.adherencePct !== null && ` · wykonanie ${p.adherencePct}%`}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className={cn("text-xs font-medium", p.daysLeft <= 2 ? "text-amber-700" : "text-gray-700")}>
                    {left(p.daysLeft)}
                  </div>
                  <div className="text-[11px] text-gray-400">
                    {p.hasFollowUp ? "ma kolejny program" : shortDate(p.endDay)}
                  </div>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
