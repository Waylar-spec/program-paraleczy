import { TrendingUp, TrendingDown, Minus, Flame, CalendarClock, Dumbbell } from "lucide-react"
import type { ReactNode } from "react"
import type { AdherenceReport } from "@/lib/analytics/adherence"
import { formatDay, formatDaysAgo, formatPct, formatUnits, pctTextClass, plural } from "./format"

function Tile({
  label,
  value,
  valueClass = "text-gray-900",
  children,
  icon,
}: {
  label: string
  value: ReactNode
  valueClass?: string
  children?: ReactNode
  icon?: ReactNode
}) {
  return (
    <div className="bg-gray-50 rounded-lg p-3 min-w-0">
      <p className="text-xs text-gray-500 mb-1 flex items-center gap-1 truncate">
        {icon}
        {label}
      </p>
      <p className={`text-xl font-bold tabular-nums ${valueClass}`}>{value}</p>
      {children && <div className="text-[11px] text-gray-500 mt-0.5 leading-snug">{children}</div>}
    </div>
  )
}

function Trend({ trend }: { trend: AdherenceReport["trend"] }) {
  if (trend.direction === null || trend.deltaPts === null) return null
  if (trend.direction === "flat") {
    return (
      <span className="inline-flex items-center gap-0.5 text-gray-500">
        <Minus size={11} aria-hidden /> bez zmian vs poprz. tydz.
      </span>
    )
  }
  const up = trend.direction === "up"
  const Icon = up ? TrendingUp : TrendingDown
  return (
    <span className={`inline-flex items-center gap-0.5 ${up ? "text-green-600" : "text-red-500"}`}>
      <Icon size={11} aria-hidden />
      {up ? "+" : "−"}
      {Math.abs(trend.deltaPts)} pp vs poprz. tydz.
    </span>
  )
}

export function AdherenceKpis({ report }: { report: AdherenceReport }) {
  const { last7, last30, thisWeek, lastWeek, daysInactive, lastActivityDay, currentStreak, longestStreak } = report
  const inactiveClass =
    daysInactive === null ? "text-gray-400" : daysInactive >= 7 ? "text-red-500" : daysInactive >= 3 ? "text-yellow-600" : "text-gray-900"

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3">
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
        icon={<CalendarClock size={12} aria-hidden />}
        value={formatDaysAgo(daysInactive)}
        valueClass={inactiveClass}
      >
        {lastActivityDay ? formatDay(lastActivityDay, { weekday: "short", day: "numeric", month: "short" }) : "brak zapisanych ćwiczeń"}
      </Tile>

      <Tile
        label="Seria"
        icon={<Flame size={12} aria-hidden />}
        value={`${currentStreak} ${plural(currentStreak, "dzień", "dni", "dni")}`}
      >
        najdłuższa: {longestStreak} {plural(longestStreak, "dzień", "dni", "dni")}
      </Tile>

      <Tile label="Sesje w tym tygodniu" icon={<Dumbbell size={12} aria-hidden />} value={thisWeek.sessions}>
        {thisWeek.activeDays} {plural(thisWeek.activeDays, "dzień", "dni", "dni")} z ćwiczeniami
        <br />
        poprz. tydzień: {lastWeek.sessions}
      </Tile>
    </div>
  )
}
