import Link from "next/link"
import { Dumbbell, ClipboardCheck, History } from "lucide-react"
import type { ActivityItem } from "@/lib/analytics/dashboard"
import { cn } from "@/lib/utils"

const TZ = "Europe/Warsaw"

function when(iso: string, now: Date): string {
  const d = new Date(iso)
  const key = (x: Date) => x.toLocaleDateString("en-CA", { timeZone: TZ })
  const time = d.toLocaleTimeString("pl-PL", { hour: "2-digit", minute: "2-digit", timeZone: TZ })
  const yesterday = new Date(now.getTime() - 86_400_000)
  if (key(d) === key(now)) return `dziś ${time}`
  if (key(d) === key(yesterday)) return `wczoraj ${time}`
  return `${d.toLocaleDateString("pl-PL", { weekday: "short", day: "numeric", month: "short", timeZone: TZ })} ${time}`
}

function painTone(p: number) {
  if (p >= 7) return "bg-red-50 text-red-700"
  if (p >= 4) return "bg-amber-50 text-amber-800"
  return "bg-emerald-50 text-emerald-700"
}

export function ActivityFeed({ items, now }: { items: ActivityItem[]; now: Date }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200">
      <div className="px-4 py-3 border-b border-gray-100">
        <h2 className="font-semibold text-gray-900 flex items-center gap-2">
          <History size={16} className="text-navy-500" aria-hidden />
          Ostatnia aktywność
        </h2>
      </div>
      {items.length === 0 ? (
        <p className="text-sm text-gray-400 text-center py-10">Brak aktywności w ostatnich 7 dniach</p>
      ) : (
        <ul className="divide-y divide-gray-100">
          {items.map((it) => {
            const Icon = it.kind === "session" ? Dumbbell : ClipboardCheck
            return (
              <li key={it.id}>
                <Link
                  href={`/pacjenci/${it.patientId}`}
                  prefetch={false}
                  className="flex items-start gap-3 px-4 py-2.5 hover:bg-gray-50/70 transition-colors"
                >
                  <Icon size={15} className="text-gray-400 mt-0.5 shrink-0" aria-hidden />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-sm font-medium text-gray-900 truncate">{it.patientName}</span>
                      <span className="text-[11px] text-gray-400 shrink-0">{when(it.at, now)}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-xs text-gray-500 min-w-0">
                      <span className="truncate">
                        {it.title}
                        {it.detail ? ` · ${it.detail}` : ""}
                      </span>
                      {it.pain !== null && (
                        <span className={cn("shrink-0 px-1.5 rounded font-medium", painTone(it.pain))}>
                          ból {it.pain}/10
                        </span>
                      )}
                    </div>
                  </div>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
