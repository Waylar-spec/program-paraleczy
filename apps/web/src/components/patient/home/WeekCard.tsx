import { Check } from "lucide-react"
import type { DayKey, WeekAdherence } from "@/lib/analytics/patient-progress"
import { Ring } from "./Ring"
import { WEEKDAYS_SHORT } from "./format"

function weekMessage(percent: number | null, anyPlanned: boolean) {
  if (!anyPlanned) return "W tym tygodniu nie masz zaplanowanych ćwiczeń."
  if (percent === null) return "Nowy tydzień. Pierwsza sesja ustawi tempo."
  if (percent >= 90) return "Pełna regularność. Tak się wraca do formy."
  if (percent >= 70) return "Bardzo dobry tydzień, trzymaj ten rytm."
  if (percent >= 40) return "Dobry początek. Każda sesja się liczy."
  return "Krótka sesja dziś to już krok do przodu."
}

/** Bieżący tydzień: pierścień wykonania na każdy dzień. */
export function WeekCard({ adherence, today }: { adherence: WeekAdherence; today: DayKey }) {
  const anyPlanned = adherence.days.some((d) => d.planned > 0)
  return (
    <div>
      <h3 className="text-[17px] font-semibold text-gray-900">Ten tydzień</h3>
      <p className="mt-1 text-[15px] leading-[21px] text-gray-600">{weekMessage(adherence.percent, anyPlanned)}</p>
      <ol className="mt-4 grid grid-cols-7" aria-label="Wykonanie w kolejnych dniach tygodnia">
        {adherence.days.map((d, i) => {
          const isToday = d.day === today
          const future = d.day > today
          const frac = d.planned > 0 ? d.done / d.planned : d.active ? 1 : 0
          return (
            <li key={d.day} className="flex flex-col items-center gap-1.5">
              <span className={`text-[13px] ${isToday ? "font-semibold text-navy-600" : "text-gray-500"}`}>{WEEKDAYS_SHORT[i]}</span>
              <Ring
                size={36}
                stroke={3}
                progress={future ? 0 : frac}
                label={future ? `${WEEKDAYS_SHORT[i]}: jeszcze przed Tobą` : `${WEEKDAYS_SHORT[i]}: ${d.done} z ${d.planned}`}
              >
                {frac >= 1 ? (
                  <span className="flex h-full w-full items-center justify-center rounded-full bg-navy-500">
                    <Check size={16} color="#fff" strokeWidth={3} />
                  </span>
                ) : (
                  <span className={`text-[14px] tabular-nums ${isToday ? "font-semibold text-gray-900" : future ? "text-gray-400" : "text-gray-600"}`}>
                    {Number(d.day.slice(8, 10))}
                  </span>
                )}
              </Ring>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
