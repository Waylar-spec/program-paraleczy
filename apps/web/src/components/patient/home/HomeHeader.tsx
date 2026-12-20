import Image from "next/image"
import { Flame } from "lucide-react"
import { HOME, daysWord } from "./format"

export function HomeHeader({
  greeting,
  firstName,
  dateLabel,
  streak,
  activeToday,
}: {
  greeting: string
  firstName: string
  dateLabel: string
  streak: number
  activeToday: boolean
}) {
  return (
    <header className="pt-2 lg:pt-0">
      <div className="flex items-center justify-between lg:hidden">
        <div className="flex items-center gap-2">
          <Image src="/logo.png" alt="" width={24} height={24} className="rounded-md" />
          <span className="text-[15px] font-semibold tracking-tight text-white">Para Leczy</span>
        </div>
        <div
          className="flex items-center gap-1.5 rounded-full px-3 py-1.5"
          style={{ background: HOME.card }}
          aria-label={`Passa: ${streak} ${daysWord(streak)} z rzędu`}
          title="Dni z rzędu z ćwiczeniami"
        >
          <Flame
            size={14}
            strokeWidth={2.4}
            color={streak > 0 ? HOME.accent : HOME.text3}
            fill={activeToday ? HOME.accent : "none"}
          />
          <span className="text-[13px] font-semibold tabular-nums" style={{ color: streak > 0 ? "#fff" : HOME.text3 }}>
            {streak}
          </span>
        </div>
      </div>

      <h1 className="mt-7 text-[30px] leading-[1.1] font-semibold tracking-[-0.03em] text-white lg:mt-0 lg:text-[34px]">
        {greeting},<br className="lg:hidden" /> {firstName}
      </h1>
      <p className="mt-2 text-[14px] first-letter:uppercase" style={{ color: HOME.text2 }}>
        {dateLabel}
      </p>
    </header>
  )
}
