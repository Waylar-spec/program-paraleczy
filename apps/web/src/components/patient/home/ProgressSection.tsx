import type { CalendarCell, PainTrend, WeekAdherence } from "@/lib/analytics/patient-progress"
import { formatVas } from "./format"

/** Liczby w jednej linijce: ten tydzień i ból. Pokazujemy tylko te, które już coś mówią. */
export function StatsLine({ adherence, trend }: { adherence: WeekAdherence; trend: PainTrend }) {
  const stats = [
    !!adherence.percent && { value: `${adherence.percent}%`, label: "planu tygodnia" },
    trend.recent !== null && { value: `${formatVas(trend.recent)}/10`, label: "średni ból" },
  ].filter((s) => s !== false)
  // Jedna samotna liczba tylko powtarzałaby kartę pod spodem.
  if (stats.length < 2) return null
  return (
    <dl className="mt-5 flex divide-x divide-gray-200">
      {stats.map((s) => <Stat key={s.label} {...s} />)}
    </dl>
  )
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className="flex flex-1 flex-col-reverse justify-end px-4 first:pl-0 last:pr-0">
      <dt className="mt-1 text-[14px] leading-[18px] text-gray-600">{label}</dt>
      <dd className="font-brand text-[26px] font-semibold leading-none tracking-[-0.02em] text-gray-900 tabular-nums">{value}</dd>
    </div>
  )
}

/** Dni z ćwiczeniami z ostatnich 4 tygodni. */
export function MonthCalendar({ weeks }: { weeks: CalendarCell[][] }) {
  const days = weeks.flat().filter((c) => c.active).length
  return (
    <div>
      <h3 className="text-[17px] font-semibold text-gray-900">Ostatnie 4 tygodnie</h3>
      <p className="mt-1 text-[15px] leading-[21px] text-gray-600">
        {days > 0 ? `Ćwiczenia w ${days} ${days === 1 ? "dniu" : "dniach"}.` : "Dni z ćwiczeniami zaznaczą się na niebiesko."}
      </p>
      <div className="mt-4 space-y-1" aria-hidden>
        {weeks.map((row) => (
          <div key={row[0].day} className="grid grid-cols-7">
            {row.map((c) => (
              <span
                key={c.day}
                className={`mx-auto flex h-9 w-9 items-center justify-center rounded-full text-[14px] tabular-nums ${
                  c.active ? "bg-navy-500 font-semibold text-white" : c.isFuture ? "text-gray-300" : "text-gray-600"
                } ${c.isToday && !c.active ? "ring-1 ring-inset ring-gray-400" : ""}`}
              >
                {c.dayOfMonth}
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}
