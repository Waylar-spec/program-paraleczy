import Link from "next/link"
import type { DashboardKpis } from "@/lib/analytics/dashboard"
import { cn } from "@/lib/utils"

function Stat({ label, value, hint, warn, href }: { label: string; value: string; hint: string; warn?: boolean; href?: string }) {
  const body = (
    <>
      <span className={cn("block font-brand text-[40px] font-semibold leading-none tracking-[-0.02em] tabular-nums", warn ? "text-red-700" : "text-gray-900")}>{value}</span>
      <span className="mt-2 block text-[16px] font-medium text-gray-900 group-hover:text-navy-600">{label}</span>
      <span className="mt-0.5 block text-[14px] leading-[19px] text-gray-600">{hint}</span>
    </>
  )
  const cls = "group block py-1 lg:px-7 lg:first:pl-1"
  return href ? <Link href={href} prefetch={false} className={cls}>{body}</Link> : <div className={cls}>{body}</div>
}

/** Cztery liczby w jednej białej karcie. */
export function KpiRow({ kpis, sessionsPerWeek }: { kpis: DashboardKpis; sessionsPerWeek: number }) {
  return (
    <div className="grid grid-cols-2 gap-x-6 gap-y-7 rounded-[20px] bg-white p-5 md:p-7 lg:grid-cols-4 lg:gap-x-0 lg:divide-x lg:divide-gray-200">
      <Stat label="Aktywni pacjenci" value={String(kpis.activePatients)} hint="z trwającym programem" />
      <Stat
        label="Wykonanie planu (7 dni)"
        value={kpis.avgAdherence7d === null ? "—" : `${kpis.avgAdherence7d}%`}
        hint={
          kpis.adherenceSample
            ? `średnia z ${kpis.adherenceSample} pacjentów, cel ${sessionsPerWeek} razy w tygodniu`
            : "brak danych"
        }
      />
      <Stat
        label="Sesje w tym tygodniu"
        value={String(kpis.sessionsThisWeek)}
        hint={`poprzedni tydzień: ${kpis.sessionsLastWeek}`}
      />
      <Stat
        label="Wymaga uwagi"
        value={String(kpis.patientsNeedingAttention)}
        hint="pacjenci z alertem pilnym lub do sprawdzenia"
        warn={kpis.patientsNeedingAttention > 0}
        href="#alerty"
      />
    </div>
  )
}
