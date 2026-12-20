import { Flame } from "lucide-react"
import type { CalendarCell, Streak } from "@/lib/analytics/patient-progress"
import { HOME, WEEKDAYS_SHORT, daysWord, shortDayLabel } from "./format"

function streakMessage(streak: Streak) {
  if (streak.current === 0) return "Jedna sesja dziś zaczyna nową passę."
  if (!streak.activeToday) return "Poćwicz dziś, żeby nie przerwać passy."
  if (streak.current >= streak.best && streak.current >= 3) return "To Twoja najdłuższa passa. Brawo!"
  return "Dzisiejszy dzień zaliczony."
}

/** Passa + kalendarz ostatnich 4 tygodni (jak StreakCalendar w Fizjofy). */
export function StreakCard({ streak, weeks }: { streak: Streak; weeks: CalendarCell[][] }) {
  const cells = weeks.flat()
  const activeCount = cells.filter((c) => c.active).length

  return (
    <section className="rounded-[26px] p-5" style={{ background: HOME.card }} aria-labelledby="streak-title">
      <div className="flex items-center gap-3">
        <span
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full"
          style={{ background: streak.current > 0 ? "rgba(45,106,224,0.18)" : HOME.cardSoft }}
        >
          <Flame
            size={20}
            color={streak.current > 0 ? HOME.accent : HOME.text3}
            fill={streak.activeToday ? HOME.accent : "none"}
          />
        </span>
        <div className="min-w-0">
          <p id="streak-title" className="text-[19px] font-semibold tracking-[-0.02em] text-white">
            {streak.current} {daysWord(streak.current)} z rzędu
          </p>
          <p className="text-[13px]" style={{ color: HOME.text2 }}>
            {streakMessage(streak)}
          </p>
        </div>
      </div>

      <div className="mt-5" role="grid" aria-label="Dni z ćwiczeniami w ostatnich 4 tygodniach">
        <div className="mb-1.5 grid grid-cols-7" role="row">
          {WEEKDAYS_SHORT.map((d) => (
            <span key={d} role="columnheader" className="text-center text-[11px] font-medium tracking-wide" style={{ color: HOME.text3 }}>
              {d}
            </span>
          ))}
        </div>
        {weeks.map((row) => (
          <div key={row[0].day} className="grid grid-cols-7" role="row">
            {row.map((c) => (
              <div key={c.day} role="gridcell" className="flex aspect-square max-h-11 items-center justify-center">
                <span
                  className={`flex h-[34px] w-[34px] items-center justify-center rounded-full text-[13px] tabular-nums ${
                    c.active ? "font-semibold text-white" : "font-medium"
                  }`}
                  style={{
                    background: c.active ? HOME.accent : "transparent",
                    color: c.active ? "#fff" : c.isFuture ? "rgba(255,255,255,0.18)" : HOME.text2,
                    boxShadow: c.isToday && !c.active ? `inset 0 0 0 1.5px ${HOME.text2}` : undefined,
                  }}
                >
                  <span aria-hidden>{c.dayOfMonth}</span>
                  <span className="sr-only">
                    {shortDayLabel(c.day)}
                    {c.isToday ? ", dziś" : ""}
                    {c.active ? ", ćwiczenia zrobione" : ""}
                  </span>
                </span>
              </div>
            ))}
          </div>
        ))}
      </div>

      <div className="mt-4 grid grid-cols-3 border-t border-white/[0.09] pt-4">
        <Stat label="Aktualna" value={`${streak.current} ${daysWord(streak.current)}`} />
        <Stat label="Najlepsza" value={`${streak.best} ${daysWord(streak.best)}`} border />
        <Stat label="W 4 tyg." value={`${activeCount} ${daysWord(activeCount)}`} border />
      </div>
    </section>
  )
}

function Stat({ label, value, border }: { label: string; value: string; border?: boolean }) {
  return (
    <div className={`px-3 first:pl-0 ${border ? "border-l border-white/[0.09]" : ""}`}>
      <p className="text-[10px] font-medium uppercase tracking-[0.1em]" style={{ color: HOME.text3 }}>
        {label}
      </p>
      <p className="mt-1 text-[16px] font-semibold tracking-[-0.02em] text-white tabular-nums">{value}</p>
    </div>
  )
}
