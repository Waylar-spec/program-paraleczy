import Link from "next/link"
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
    <div className="bg-white rounded-[20px] border border-gray-200">
      <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
        <h2 className="text-[19px] font-semibold text-gray-900">
          Kończące się programy
        </h2>
        <span className="text-xs text-gray-600">{days} dni</span>
      </div>
      {programs.length === 0 ? (
        <p className="text-sm text-gray-600 text-center py-8">Żaden program nie kończy się w ciągu {days} dni</p>
      ) : (
        <ul className="divide-y divide-gray-100">
          {programs.map((p) => (
            <li key={p.programId}>
              <Link
                href={`/pacjenci/${p.patientId}`}
                prefetch={false}
                className="flex items-center gap-3 px-5 py-3 hover:bg-gray-50/70 transition-colors"
              >
                <div className="min-w-0 flex-1">
                  <div className="text-[16px] font-medium text-gray-900 truncate">{p.patientName}</div>
                  <div className="text-[14px] text-gray-600 truncate">
                    {p.programName}
                    {p.adherencePct !== null && `, wykonanie ${p.adherencePct}%`}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className={cn("text-[14px] font-medium", p.daysLeft <= 2 ? "text-amber-700" : "text-gray-700")}>
                    {left(p.daysLeft)}
                  </div>
                  <div className="text-xs text-gray-600">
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
