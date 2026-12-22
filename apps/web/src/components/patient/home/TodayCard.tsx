"use client"

import Link from "next/link"
import { useRef, useState } from "react"
import { Check, ChevronLeft, ChevronRight, Dumbbell, Play } from "lucide-react"
import { clearQuickStart, requestQuickStart } from "../player/quickStart"
import { Ring } from "./Ring"
import { HOME, exercisesWord, plural } from "./format"

export type TodayProgram = {
  id: string
  name: string
  /** Np. „ACL · Faza 2: Wzmacnianie" dla programu z protokołu. */
  subtitle: string | null
  total: number
  doneToday: number
  thumbnails: { url: string; name: string }[]
}

// Ekran startowy pacjenta: jedna karta na każdy aktywny program. Przy kilku programach
// karty przesuwa się palcem (scroll-snap), a kropki pod spodem pokazują, która jest widoczna.
// Na start widoczny jest pierwszy program, który ma jeszcze coś do zrobienia dziś.

export function TodayCard({ kod, programs }: { kod: string; programs: TodayProgram[] }) {
  const scroller = useRef<HTMLDivElement>(null)
  const firstOpen = Math.max(0, programs.findIndex((p) => p.doneToday < p.total))
  const ordered = programs.length > 1 ? [...programs.slice(firstOpen), ...programs.slice(0, firstOpen)] : programs
  const [active, setActive] = useState(0)
  const drag = useRef<{ x: number; left: number; moved: boolean } | null>(null)

  if (programs.length === 0) {
    return (
      <section className="rounded-[26px] p-6 text-center" style={{ background: HOME.card }}>
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full" style={{ background: HOME.cardSoft }}>
          <Dumbbell size={20} color={HOME.text2} />
        </div>
        <p className="text-[15px] font-semibold text-white">Nie masz jeszcze aktywnego programu</p>
        <p className="mt-1 text-[13px]" style={{ color: HOME.text2 }}>
          Fizjoterapeuta wkrótce przypisze Ci ćwiczenia.
        </p>
      </section>
    )
  }

  if (ordered.length === 1) return <ProgramCard kod={kod} p={ordered[0]} />

  const total = programs.reduce((s, p) => s + p.total, 0)
  const done = programs.reduce((s, p) => s + Math.min(p.doneToday, p.total), 0)

  // Karty mają ~86% szerokości, więc z boku widać kawałek następnej. Pozycję liczymy po kartach.
  function slides() {
    return Array.from(scroller.current?.children ?? []) as HTMLElement[]
  }

  function onScroll() {
    const el = scroller.current
    if (!el) return
    const list = slides()
    let idx = 0
    let best = Infinity
    list.forEach((c, i) => {
      const d = Math.abs(c.offsetLeft - el.offsetLeft - el.scrollLeft)
      if (d < best) { best = d; idx = i }
    })
    if (idx !== active) setActive(idx)
  }

  function goTo(i: number) {
    const el = scroller.current
    const target = slides()[Math.max(0, Math.min(ordered.length - 1, i))]
    if (el && target) el.scrollTo({ left: target.offsetLeft - el.offsetLeft, behavior: "smooth" })
  }

  // Przeciąganie myszką (na komputerze); dotyk działa natywnie.
  function onPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (e.pointerType !== "mouse" || !scroller.current) return
    drag.current = { x: e.clientX, left: scroller.current.scrollLeft, moved: false }
  }
  function onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const d = drag.current
    const el = scroller.current
    if (!d || !el) return
    const dx = e.clientX - d.x
    if (Math.abs(dx) > 5 && !d.moved) {
      d.moved = true
      el.style.scrollSnapType = "none"
    }
    if (d.moved) el.scrollLeft = d.left - dx
  }
  function onPointerUp(e: React.PointerEvent<HTMLDivElement>) {
    const d = drag.current
    const el = scroller.current
    drag.current = null
    if (!d || !el || !d.moved) return
    const dx = e.clientX - d.x
    el.style.scrollSnapType = ""
    goTo(Math.abs(dx) > 40 ? active + (dx < 0 ? 1 : -1) : active)
  }
  function onClickCapture(e: React.MouseEvent) {
    // Po przeciągnięciu nie otwieraj programu
    if (scroller.current?.dataset.dragged === "1") {
      e.preventDefault()
      e.stopPropagation()
      delete scroller.current.dataset.dragged
    }
  }

  return (
    <section aria-label="Ćwiczenia na dziś">
      <div className="mb-2 flex items-center justify-between gap-2 px-1">
        <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em]" style={{ color: HOME.text3 }}>
          Dziś · {programs.length} {plural(programs.length, "program", "programy", "programów")} · razem {done}/{total}
        </p>
        <div className="hidden gap-1.5 [@media(hover:hover)]:flex">
          <button
            type="button"
            onClick={() => goTo(active - 1)}
            disabled={active === 0}
            aria-label="Poprzedni program"
            className="flex h-8 w-8 items-center justify-center rounded-full text-white transition-opacity disabled:opacity-30"
            style={{ background: HOME.cardSoft }}
          >
            <ChevronLeft size={16} />
          </button>
          <button
            type="button"
            onClick={() => goTo(active + 1)}
            disabled={active === ordered.length - 1}
            aria-label="Następny program"
            className="flex h-8 w-8 items-center justify-center rounded-full text-white transition-opacity disabled:opacity-30"
            style={{ background: HOME.cardSoft }}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>
      <div
        ref={scroller}
        onScroll={onScroll}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={(e) => {
          if (drag.current?.moved && scroller.current) scroller.current.dataset.dragged = "1"
          onPointerUp(e)
        }}
        onPointerLeave={(e) => drag.current && onPointerUp(e)}
        onClickCapture={onClickCapture}
        onDragStart={(e) => e.preventDefault()}
        className="flex gap-3 snap-x snap-mandatory overflow-x-auto scroll-px-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden [@media(hover:hover)]:cursor-grab select-none"
      >
        {ordered.map((p, i) => (
          <div key={p.id} className="w-[86%] shrink-0 snap-start" aria-roledescription="slajd" aria-label={`${i + 1} z ${ordered.length}`}>
            <ProgramCard kod={kod} p={p} />
          </div>
        ))}
      </div>
      <div className="mt-2.5 flex justify-center gap-1.5" role="tablist">
        {ordered.map((p, i) => (
          <button
            key={p.id}
            type="button"
            role="tab"
            aria-selected={i === active}
            aria-label={`Pokaż: ${p.name}`}
            onClick={() => goTo(i)}
            className="h-1.5 rounded-full transition-all"
            style={{ width: i === active ? 18 : 6, background: i === active ? HOME.accent : "rgba(255,255,255,0.2)" }}
          />
        ))}
      </div>
    </section>
  )
}

function ProgramCard({ kod, p }: { kod: string; p: TodayProgram }) {
  const done = Math.min(p.doneToday, p.total)
  const allDone = p.total > 0 && done >= p.total
  const left = p.total - done

  return (
    <div className="overflow-hidden rounded-[26px]" style={{ background: HOME.card }}>
      <Link
        href={`/p/${kod}/program/${p.id}`}
        prefetch={false}
        onClick={clearQuickStart}
        className="block transition-colors hover:bg-white/[0.03]"
      >
        <div className="flex items-center gap-4 p-5 pb-4">
          <Ring size={64} stroke={5} progress={p.total ? done / p.total : 0} color={allDone ? HOME.success : HOME.accent}>
            <span className="text-[15px] font-semibold tabular-nums text-white">
              {done}
              <span style={{ color: HOME.text3 }}>/{p.total}</span>
            </span>
          </Ring>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[10.5px] font-semibold uppercase tracking-[0.14em]" style={{ color: HOME.text3 }}>
              {p.subtitle ?? "Dziś"}
            </p>
            <h2 className="mt-1 line-clamp-2 text-[17px] font-semibold leading-tight tracking-[-0.02em] text-white">{p.name}</h2>
            <p className="mt-1 text-[13px]" style={{ color: HOME.text2 }}>
              {allDone
                ? "Wszystko zrobione — do jutra!"
                : done === 0
                  ? `${p.total} ${exercisesWord(p.total)} na dziś`
                  : `Zostało ${left} ${exercisesWord(left)}`}
            </p>
          </div>
          {allDone ? (
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#4ADE80]/15">
              <Check size={15} color={HOME.success} strokeWidth={3} />
            </span>
          ) : (
            <ChevronRight size={18} color={HOME.text3} className="shrink-0" aria-hidden />
          )}
        </div>

        {p.thumbnails.length > 0 && (
          <div className="flex gap-2 overflow-x-auto px-5 pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {p.thumbnails.map((t, i) => (
              // eslint-disable-next-line @next/next/no-img-element -- miniatury z różnych hostów (Supabase/CDN mediów)
              <img
                key={i}
                src={t.url}
                alt={t.name}
                loading="lazy"
                className="h-16 w-16 shrink-0 rounded-xl object-cover"
                style={{ background: HOME.cardSoft }}
              />
            ))}
          </div>
        )}
      </Link>

      <div className="p-4 pt-0">
        <Link
          href={`/p/${kod}/program/${p.id}`}
          prefetch={false}
          onClick={() => (allDone ? clearQuickStart() : requestQuickStart(p.id))}
          className="flex h-12 items-center justify-center gap-2 rounded-full text-[15px] font-semibold text-white transition-transform active:scale-[0.98]"
          style={{ background: allDone ? HOME.cardSoft : HOME.accent }}
        >
          {allDone ? (
            "Zobacz ćwiczenia"
          ) : (
            <>
              <Play size={14} fill="#fff" strokeWidth={0} />
              {done === 0 ? "Ćwicz teraz" : "Kontynuuj"}
            </>
          )}
        </Link>
      </div>
    </div>
  )
}
