import { fmtDays } from "./StatsStrip"
import { Check } from "lucide-react"
import type { DayKey, WeekAdherence } from "@/lib/analytics/patient-progress"
import { Ring } from "./Ring"
import { HOME, WEEKDAYS_SHORT } from "./format"

function weekMessage(percent: number | null, anyPlanned: boolean) {
  if (!anyPlanned) return "W tym tygodniu nie masz zaplanowanych ćwiczeń."
  if (percent === null) return "Nowy tydzień — pierwsza sesja ustawi tempo."
  if (percent >= 90) return "Pełna regularność. Tak się wraca do formy."
  if (percent >= 70) return "Bardzo dobry tydzień — trzymaj ten rytm."
  if (percent >= 40) return "Dobry początek. Każda sesja się liczy."
  return "Krótka sesja dziś to już krok do przodu."
}

/** Bieżący tydzień: pierścień wykonania na każdy dzień + współpraca w %. */
export function WeekCard({ adherence, today }: { adherence: WeekAdherence; today: DayKey }) {
  const anyPlanned = adherence.days.some((d) => d.planned > 0)
  return (
    <section className="rounded-[26px] p-5" style={{ background: HOME.card }} aria-labelledby="week-title">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p id="week-title" className="text-[10.5px] font-semibold uppercase tracking-[0.14em]" style={{ color: HOME.text3 }}>
            Ten tydzień
          </p>
          <p className="mt-2 text-[13px] leading-snug" style={{ color: HOME.text2 }}>
            {weekMessage(adherence.percent, anyPlanned)}
          </p>
        </div>
        {adherence.percent !== null && (
          <div className="shrink-0 text-right">
            <p className="text-[34px] font-normal leading-none tracking-[-0.04em] text-white tabular-nums">
              {adherence.percent}
              <span className="text-[18px]" style={{ color: HOME.text2 }}>%</span>
            </p>
            <p className="mt-1.5 text-[11.5px] tabular-nums" style={{ color: HOME.text3 }}>
              {fmtDays(adherence.done)} z {fmtDays(adherence.planned)} dni treningowych
            </p>
          </div>
        )}
      </div>

      <ol className="mt-5 grid grid-cols-7 gap-1" aria-label="Wykonanie w kolejnych dniach tygodnia">
        {adherence.days.map((d, i) => {
          const isToday = d.day === today
          const future = d.day > today
          const frac = d.planned > 0 ? d.done / d.planned : d.active ? 1 : 0
          const full = frac >= 1
          return (
            <li key={d.day} className="flex flex-col items-center gap-2">
              <span
                className="text-[11px] font-medium tracking-wide"
                style={{ color: isToday ? "#fff" : HOME.text3 }}
              >
                {WEEKDAYS_SHORT[i]}
              </span>
              <Ring
                size={36}
                stroke={3}
                progress={future ? 0 : frac}
                track={future ? "rgba(255,255,255,0.06)" : "rgba(255,255,255,0.12)"}
                label={
                  future
                    ? `${WEEKDAYS_SHORT[i]}: jeszcze przed Tobą`
                    : `${WEEKDAYS_SHORT[i]}: ${d.done} z ${d.planned}`
                }
              >
                {full ? (
                  <span className="flex h-[26px] w-[26px] items-center justify-center rounded-full" style={{ background: HOME.accent }}>
                    <Check size={13} color="#fff" strokeWidth={3} />
                  </span>
                ) : (
                  <span
                    className="text-[12px] font-medium tabular-nums"
                    style={{ color: isToday ? "#fff" : future ? "rgba(255,255,255,0.25)" : HOME.text2 }}
                  >
                    {Number(d.day.slice(8, 10))}
                  </span>
                )}
              </Ring>
              <span
                className="h-1 w-1 rounded-full"
                style={{ background: isToday ? HOME.accent : "transparent" }}
                aria-hidden
              />
            </li>
          )
        })}
      </ol>
    </section>
  )
}
