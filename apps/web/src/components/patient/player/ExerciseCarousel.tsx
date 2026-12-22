"use client"

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react"
import { Check, Dumbbell, Flag, Hand } from "lucide-react"
import { RingProgress } from "./RingProgress"
import { P } from "./theme"

export type CarouselItem = {
  id: string
  name: string
  still: string | null
  /** Grey label on a card that isn't playing ("3 serie", "Do wykonania"). */
  idleLabel: string
  /** Inside the ring on a card that isn't playing ("0:45", "10×"). */
  idleRing: string
  sets: number
  /** Talk cards (welcome / wrap-up) show an icon instead of a still. */
  icon?: "hello" | "finish"
  /** Oddech ma znak Para Leczy zamiast zdjęcia. */
  breath?: boolean
}

export type ActiveCardView = {
  label: string
  labelColor: string
  ringProgress: number
  ringColor: string
  ringContent: ReactNode
  segments?: number[]
}

const GAP = 10
/** Share of the row the active card takes, leaving a peek of its neighbours. */
const RATIO = 0.86
const MAX_W = 330

function setNotches(sets: number) {
  return sets > 1 ? Array.from({ length: sets - 1 }, (_, i) => (i + 1) / sets) : undefined
}

/** Horizontal, snapping row of exercise cards; the one playing stays centred. */
export function ExerciseCarousel({
  items,
  active,
  view,
  doneIds,
  onSelect,
}: {
  items: CarouselItem[]
  active: number
  view: ActiveCardView
  doneIds: string[]
  onSelect: (index: number) => void
}) {
  const scroller = useRef<HTMLDivElement>(null)
  const [rowW, setRowW] = useState(0)
  const mounted = useRef(false)

  useLayoutEffect(() => {
    const el = scroller.current
    if (!el) return
    const ro = new ResizeObserver(() => setRowW(el.clientWidth))
    ro.observe(el)
    setRowW(el.clientWidth)
    return () => ro.disconnect()
  }, [])

  const cardW = rowW ? Math.min(MAX_W, Math.round((rowW - 32) * RATIO)) : 0
  const sidePad = rowW ? Math.max(16, (rowW - cardW) / 2) : 16

  useEffect(() => {
    const el = scroller.current
    if (!el || !cardW) return
    el.scrollTo({ left: active * (cardW + GAP), behavior: mounted.current ? "smooth" : "instant" })
    mounted.current = true
  }, [active, cardW])

  return (
    <div
      ref={scroller}
      className="flex overflow-x-auto snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      style={{ gap: GAP, paddingLeft: sidePad, paddingRight: sidePad, scrollPaddingInline: sidePad }}
    >
      {items.map((it, i) => {
        const isActive = i === active
        const done = doneIds.includes(it.id)
        return (
          <button
            key={it.id}
            type="button"
            onClick={() => !isActive && onSelect(i)}
            aria-current={isActive ? "step" : undefined}
            aria-label={it.icon ? it.name : `${i + (items[0]?.icon ? 0 : 1)}. ${it.name}`}
            className="snap-center shrink-0 flex items-center gap-3.5 rounded-[18px] border py-3.5 pl-3.5 pr-3.5 text-left transition-[border-color,opacity] active:opacity-80"
            style={{
              width: cardW || "86%",
              background: P.card,
              // 40% of the state colour: accent while working, green on a break.
              borderColor: isActive ? `${view.labelColor}66` : "transparent",
            }}
          >
            <div className="w-[52px] h-[52px] rounded-[11px] overflow-hidden shrink-0 flex items-center justify-center" style={{ background: P.thumb }}>
              {it.icon ? (
                it.icon === "hello" ? <Hand size={22} style={{ color: P.accent }} /> : <Flag size={22} style={{ color: P.success }} />
              ) : it.breath ? (
                <span className="flex h-full w-full items-center justify-center bg-navy-50">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/logo.png" alt="" className="h-[68%] w-auto" />
                </span>
              ) : it.still ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={it.still} alt="" loading="lazy" className="w-full h-full object-cover" />
              ) : (
                <Dumbbell size={20} className="text-white/25" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <p
                className="text-[13px] font-semibold truncate"
                style={{ color: isActive ? view.labelColor : done ? P.success : P.text2 }}
              >
                {isActive ? view.label : done ? "Ukończono" : it.idleLabel}
              </p>
              <p className="mt-[5px] text-[16.5px] font-semibold tracking-[-0.02em] leading-tight text-white truncate">{it.name}</p>
            </div>
            {isActive ? (
              <RingProgress
                progress={view.ringProgress}
                color={view.ringColor}
                segments={view.segments}
                segmentColor={P.card}
              >
                <span className="text-[12px] font-semibold tabular-nums text-white leading-none">{view.ringContent}</span>
              </RingProgress>
            ) : done ? (
              <div className="w-[46px] h-[46px] rounded-full flex items-center justify-center shrink-0" style={{ background: P.success }}>
                <Check size={18} strokeWidth={3} className="text-black" />
              </div>
            ) : (
              <RingProgress progress={0} color={P.accent} segments={setNotches(it.sets)} segmentColor={P.card}>
                <span className="text-[11.5px] font-semibold tabular-nums text-white/80 leading-none">{it.idleRing}</span>
              </RingProgress>
            )}
          </button>
        )
      })}
    </div>
  )
}
