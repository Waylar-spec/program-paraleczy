"use client"

import { useEffect, useRef } from "react"
import type { Streak } from "@/lib/analytics/patient-progress"
import { daysWord, plural } from "./format"

function message(s: Streak) {
  if (s.current === 0) return "Zrób dziś trening, a płomień się zapali."
  if (!s.activeToday) {
    if (s.lastChance) return "Poćwicz dziś, żeby płomień nie zgasł."
    return "Dzień przerwy mieści się w planie. Płomień czeka na kolejny trening."
  }
  if (s.current >= 3 && s.current >= s.best) return "To Twoja najdłuższa passa. Brawo!"
  return s.best > s.current ? `Dziś zaliczone. Twój rekord to ${s.best}.` : "Dziś zaliczone."
}

/** Passa z płomieniem. Zapala się raz, po dzisiejszym treningu; potem świeci spokojnie. */
export function StreakCard({ streak, today }: { streak: Streak; today: string }) {
  const flame = useRef<SVGSVGElement>(null)
  const { activeToday, current } = streak

  useEffect(() => {
    if (!activeToday) return
    try {
      if (localStorage.getItem("pl-plomien") === today) return
      localStorage.setItem("pl-plomien", today)
    } catch {
      return
    }
    flame.current?.classList.add("pl-plomien-start")
  }, [activeToday, today])

  const unit = streak.restDays ? plural(current, "trening", "treningi", "treningów") : daysWord(current)
  return (
    <div className="mt-5 flex items-center gap-4 rounded-[24px] bg-white px-5 py-4 lg:bg-gray-50">
      <svg ref={flame} viewBox="0 0 48 60" className="h-[52px] w-[42px] shrink-0 overflow-visible" aria-hidden>
        <path
          className="pl-plomien-zewn"
          fill={activeToday ? "#F9732B" : "#C9CCD6"}
          d="M25 1c2.2 9.4-2.6 14.4-7.6 19.8C11.6 27 5 32.600 5 41.500 5 52 13.400 59 24 59s19-7 19-17.500c0-8.300-4.400-14.200-8-18.500-.5 4.600-2.200 7.400-5 9C31.600 20.800 31.400 8.600 25 1Z"
        />
        <path
          className="pl-plomien-wewn"
          fill={activeToday ? "#FFC53D" : "#E6E8EE"}
          d="M24.500 33c.4 4.600-2.300 6.700-4.800 9.300-1.900 2-3.200 4-3.200 6.700 0 4.700 3.300 8 7.700 8s7.800-3.200 7.800-7.900c0-3.500-1.700-6-3.200-7.800-.4 1.800-1.100 2.900-2.300 3.600.4-4.200-.1-8.700-2-11.900Z"
        />
      </svg>
      <div className="min-w-0">
        <p className="font-brand text-[22px] font-semibold leading-[1.15] text-gray-900">
          {current > 0 ? `${current} ${unit} z rzędu` : "Zacznij passę"}
        </p>
        <p className="mt-1 text-[15px] leading-[21px] text-gray-600">{message(streak)}</p>
      </div>
    </div>
  )
}
