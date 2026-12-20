import { Flame, CalendarCheck, Activity, Dumbbell, TrendingDown, TrendingUp, Minus } from "lucide-react"
import type { PainTrend, Streak, WeekAdherence } from "@/lib/analytics/patient-progress"
import { HOME, plural } from "./format"

/**
 * Pulpit — cztery liczby, które pacjent ogląda najczęściej (jak w Fizjofy):
 * passa, współpraca w tym tygodniu, ból z ostatnich 7 dni, dzisiejszy postęp.
 */
export function StatsStrip({
  streak,
  adherence,
  trend,
  doneToday,
  totalToday,
}: {
  streak: Streak
  adherence: WeekAdherence
  trend: PainTrend
  doneToday: number
  totalToday: number
}) {
  const painIcon =
    trend.direction === "down" ? TrendingDown : trend.direction === "up" ? TrendingUp : Minus
  const painHint =
    trend.direction === "down"
      ? "maleje"
      : trend.direction === "up"
        ? "rośnie"
        : trend.direction === "stable"
          ? "bez zmian"
          : "ostatnie 7 dni"

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <Tile
        icon={Flame}
        tint="#F59E0B"
        label="Passa"
        value={String(streak.current)}
        unit={plural(streak.current, "dzień", "dni", "dni")}
        hint={streak.best > streak.current ? `rekord: ${streak.best}` : streak.current > 0 ? "Twój rekord!" : "zacznij dziś"}
      />
      <Tile
        icon={CalendarCheck}
        tint={HOME.success}
        label="Ten tydzień"
        value={adherence.percent === null ? "—" : `${adherence.percent}`}
        unit={adherence.percent === null ? "" : "%"}
        hint={adherence.planned ? `${fmtDays(adherence.done)} z ${fmtDays(adherence.planned)} dni treningowych` : "plan startuje"}
        bar={adherence.percent}
      />
      <Tile
        icon={Activity}
        tint={trend.direction === "up" ? HOME.accent : "#60A5FA"}
        label="Ból"
        value={trend.recent === null ? "—" : trend.recent.toLocaleString("pl-PL")}
        unit={trend.recent === null ? "" : "/10"}
        hint={painHint}
        hintIcon={trend.recent === null ? undefined : painIcon}
      />
      <Tile
        icon={Dumbbell}
        tint={HOME.accent}
        label="Dziś"
        value={String(doneToday)}
        unit={totalToday ? `/ ${totalToday}` : ""}
        hint={totalToday === 0 ? "dzień wolny" : doneToday >= totalToday ? "wszystko zrobione" : plural(totalToday - doneToday, "zostało 1 ćwiczenie", `zostały ${totalToday - doneToday} ćwiczenia`, `zostało ${totalToday - doneToday} ćwiczeń`)}
        bar={totalToday ? Math.round((doneToday / totalToday) * 100) : null}
      />
    </div>
  )
}

function Tile({
  icon: Icon,
  tint,
  label,
  value,
  unit,
  hint,
  hintIcon: HintIcon,
  bar,
}: {
  icon: typeof Flame
  tint: string
  label: string
  value: string
  unit: string
  hint: string
  hintIcon?: typeof Flame
  bar?: number | null
}) {
  return (
    <div className="flex min-w-0 flex-col rounded-[20px] p-4" style={{ background: HOME.card }}>
      <div className="flex items-center gap-2">
        <span
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[9px]"
          style={{ background: `${tint}1f`, color: tint }}
        >
          <Icon size={15} strokeWidth={2.4} />
        </span>
        <span className="truncate text-[12px] font-medium" style={{ color: HOME.text2 }}>
          {label}
        </span>
      </div>
      <p className="mt-3 flex items-baseline gap-1 text-white">
        <span className="text-[28px] font-semibold leading-none tracking-[-0.03em] tabular-nums">{value}</span>
        {unit && (
          <span className={`text-[13px] font-medium ${unit === "%" ? "-ml-1" : ""}`} style={{ color: HOME.text2 }}>
            {unit}
          </span>
        )}
      </p>
      {typeof bar === "number" && (
        <div className="mt-3 h-1 overflow-hidden rounded-full bg-white/[0.07]">
          <div className="h-full rounded-full" style={{ width: `${Math.min(100, bar)}%`, background: tint }} />
        </div>
      )}
      <p className="mt-2 flex items-center gap-1 truncate text-[11.5px]" style={{ color: HOME.text3 }}>
        {HintIcon && <HintIcon size={12} />}
        {hint}
      </p>
    </div>
  )
}

/** 2,5 zamiast 2.5; całe liczby bez przecinka. */
export function fmtDays(n: number) {
  return Number.isInteger(n) ? String(n) : n.toLocaleString("pl-PL", { maximumFractionDigits: 1 })
}
