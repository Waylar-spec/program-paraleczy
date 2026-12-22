import { TrendingUp, TrendingDown, Minus } from "lucide-react"
import type { ReactNode } from "react"
import type { AdherenceReport } from "@/lib/analytics/adherence"
import { formatDay, formatDaysAgo, formatPct, formatUnits, pctTextClass, plural } from "./format"

function Tile({
  label,
  value,
  valueClass = "text-gray-900",
  children,
  }: {
  label: string
  value: ReactNode
  valueClass?: string
  children?: ReactNode
}) {
  return (
    <div className="min-w-0">
      <p className="mb-1.5 text-sm font-medium text-gray-900">
        {label}
      </p>
      <p className={`font-brand text-[28px] font-semibold leading-none tracking-[-0.02em] tabular-nums ${valueClass}`}>{value}</p>
      {children && <div className="mt-1.5 text-xs leading-snug text-gray-600">{children}</div>}
    </div>
  )
}

function Trend({ trend }: { trend: AdherenceReport["trend"] }) {
  if (trend.direction === null || trend.deltaPts === null) return null
  if (trend.direction === "flat") {
    return (
      <span className="inline-flex items-center gap-0.5 text-gray-500">
        <Minus size={11} aria-hidden /> bez zmian do poprz. tyg.
      </span>
    )
  }
  const up = trend.direction === "up"
  const Icon = up ? TrendingUp : TrendingDown
  return (
    <span className={`inline-flex items-center gap-0.5 ${up ? "text-green-600" : "text-red-500"}`}>
      <Icon size={11} aria-hidden />
      {up ? "+" : "−"}
      {Math.abs(trend.deltaPts)} pkt proc. do poprz. tyg.
    </span>
  )
}

export function AdherenceKpis({ report }: { report: AdherenceReport }) {
  const { last7, last30, thisWeek, lastWeek, daysInactive, lastActivityDay, currentStreak, longestStreak } = report
  const inactiveClass =
    daysInactive === null ? "text-gray-400" : daysInactive >= 7 ? "text-red-500" : daysInactive >= 3 ? "text-yellow-600" : "text-gray-900"

  return (
    <div className="grid grid-cols-2 gap-x-6 gap-y-6 md:grid-cols-3">
      <Tile label="Zaangażowanie 7 dni" value={formatPct(last7.pct)} valueClass={pctTextClass(last7.pct)}>
        {last7.pct !== null ? (
          <>
            {formatUnits(last7.done)} z {formatUnits(last7.planned)} dni treningowych
            <br />
            <Trend trend={report.trend} />
          </>
        ) : (
          "brak planu w tym okresie"
        )}
      </Tile>

      <Tile label="Zaangażowanie 30 dni" value={formatPct(last30.pct)} valueClass={pctTextClass(last30.pct)}>
        {last30.pct !== null ? `${formatUnits(last30.done)} z ${formatUnits(last30.planned)} dni treningowych` : "brak planu w tym okresie"}
      </Tile>

      <Tile
        label="Ostatnia aktywność"
        value={formatDaysAgo(daysInactive)}
        valueClass={inactiveClass}
      >
        {lastActivityDay ? formatDay(lastActivityDay, { weekday: "short", day: "numeric", month: "short" }) : "brak zapisanych ćwiczeń"}
      </Tile>

      <Tile
        label="Seria"
        value={`${currentStreak} ${plural(currentStreak, "dzień", "dni", "dni")}`}
      >
        najdłuższa: {longestStreak} {plural(longestStreak, "dzień", "dni", "dni")}
      </Tile>

      <Tile label="Sesje w tym tygodniu" value={thisWeek.sessions}>
        {thisWeek.activeDays} {plural(thisWeek.activeDays, "dzień", "dni", "dni")} z ćwiczeniami
        <br />
        poprz. tydzień: {lastWeek.sessions}
      </Tile>
    </div>
  )
}
