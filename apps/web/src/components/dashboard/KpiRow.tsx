import Link from "next/link"
import { Users, Activity, CalendarCheck, BellRing } from "lucide-react"
import type { DashboardKpis } from "@/lib/analytics/dashboard"
import { cn } from "@/lib/utils"

function Tile({
  icon: Icon,
  label,
  value,
  hint,
  tone = "default",
  href,
}: {
  icon: typeof Users
  label: string
  value: string
  hint?: string
  tone?: "default" | "warn"
  href?: string
}) {
  const body = (
    <>
      <div className="flex items-center gap-2 text-sm text-gray-500">
        <Icon size={16} className={tone === "warn" ? "text-amber-600" : "text-navy-500"} aria-hidden />
        {label}
      </div>
      <div className={cn("mt-2 text-3xl font-semibold tabular-nums", tone === "warn" ? "text-amber-700" : "text-gray-900")}>
        {value}
      </div>
      {hint && <div className="mt-1 text-xs text-gray-400">{hint}</div>}
    </>
  )
  const cls = "bg-white rounded-xl border border-gray-200 p-4 block"
  return href ? (
    <Link href={href} prefetch={false} className={cn(cls, "hover:border-navy-100 hover:bg-navy-50/30 transition-colors")}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  )
}

export function KpiRow({ kpis, sessionsPerWeek }: { kpis: DashboardKpis; sessionsPerWeek: number }) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <Tile icon={Users} label="Aktywni pacjenci" value={String(kpis.activePatients)} hint="z trwającym programem" />
      <Tile
        icon={Activity}
        label="Wykonanie planu (7 dni)"
        value={kpis.avgAdherence7d === null ? "—" : `${kpis.avgAdherence7d}%`}
        hint={
          kpis.adherenceSample
            ? `średnia z ${kpis.adherenceSample} pacj. · cel ${sessionsPerWeek}× w tyg.`
            : "brak danych"
        }
      />
      <Tile
        icon={CalendarCheck}
        label="Sesje w tym tygodniu"
        value={String(kpis.sessionsThisWeek)}
        hint={`poprzedni tydzień: ${kpis.sessionsLastWeek}`}
      />
      <Tile
        icon={BellRing}
        label="Wymaga uwagi"
        value={String(kpis.patientsNeedingAttention)}
        hint="pacjenci z alertem pilnym lub do sprawdzenia"
        tone={kpis.patientsNeedingAttention > 0 ? "warn" : "default"}
        href="#alerty"
      />
    </div>
  )
}
