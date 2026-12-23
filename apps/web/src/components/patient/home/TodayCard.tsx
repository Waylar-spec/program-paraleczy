"use client"

import Link from "next/link"
import { useRef, useState, type ReactNode } from "react"
import { useRouter } from "next/navigation"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { MarkDoneFlow } from "../MarkDoneFlow"
import { clearQuickStart, requestExercise, requestQuickStart } from "../player/quickStart"
import { ExerciseRow } from "../session/ExerciseRow"
import { ExerciseThumb } from "../session/ExerciseThumb"
import { PrintLink } from "../session/primitives"
import { groupConsecutive, type ExerciseData, type ExerciseItem } from "../session/model"
import { exercisesWord, plural } from "./format"

export type TodayProgram = {
  id: string
  name: string
  /** Np. „Faza 2: Wzmacnianie” dla programu z protokołu. */
  phase: string | null
  items: ExerciseItem[]
  doneIds: string[]
  minutes: number
  photo: ExerciseData | null
}

// Góra ekranu startowego: duże zdjęcie z ćwiczenia, „Ćwicz teraz” i lista na dziś.
// Przy kilku programach zdjęcia przesuwa się palcem (scroll-snap), a lista pod spodem
// pokazuje ten, który jest widoczny. Pierwszy jest program, który ma jeszcze coś na dziś.

export function TodayCard({ kod, programs, hello, streak }: { kod: string; programs: TodayProgram[]; hello: string; streak: ReactNode }) {
  const router = useRouter()
  const [active, setActive] = useState(0)
  const [marking, setMarking] = useState<TodayProgram | null>(null)
  // Okno jest poza karuzelą, żeby jej przewijanie i maska nie łapały dotyku.
  const flow = marking && (
    <MarkDoneFlow
      kod={kod}
      programId={marking.id}
      left={marking.items.length - doneCount(marking)}
      onClose={(saved) => {
        setMarking(null)
        if (saved) router.refresh()
      }}
    />
  )

  if (programs.length === 0) {
    return (
      <section className="pt-10 lg:pt-0">
        <p className="text-[16px] text-gray-600">{hello}</p>
        <h1 className="mt-1.5 text-[34px] font-semibold leading-[1.08] text-gray-900 lg:text-[44px]">Twój program jest w przygotowaniu</h1>
        <p className="mt-3 max-w-md text-[16px] leading-relaxed text-gray-600">
          Gdy fizjoterapeuta przypisze Ci ćwiczenia, zobaczysz je tutaj. Masz pytanie? Napisz na czacie.
        </p>
        <Link href={`/p/${kod}/czat`} prefetch={false} className="mt-6 inline-flex h-12 items-center rounded-full bg-navy-500 px-7 text-[16px] font-semibold text-white hover:bg-navy-600">
          Napisz wiadomość
        </Link>
      </section>
    )
  }

  if (programs.length === 1) {
    const p = programs[0]
    return (
      <section aria-label="Ćwiczenia na dziś">
        <Photo p={p} className="-mx-5 aspect-[4/3] max-h-[44vh] w-[calc(100%+2.5rem)] rounded-b-[32px] sm:mx-0 sm:mt-5 sm:aspect-video sm:w-full sm:rounded-[28px] lg:mt-0 lg:max-h-[460px]" />
        <p className="mt-6 text-[16px] text-gray-600">{hello}</p>
        <h1 className="mt-1 text-[38px] font-semibold leading-[1.05] text-gray-900 lg:text-[48px]">
          {isDone(p) ? "Na dziś zrobione" : "Dzisiejszy trening"}
        </h1>
        <Meta p={p} label={p.phase ?? p.name} />
        <Start kod={kod} p={p} onMark={() => setMarking(p)} />
        {streak}
        <Plan kod={kod} p={p} />
        {flow}
      </section>
    )
  }

  return (
    <>
      <Carousel kod={kod} programs={programs} hello={hello} active={active} setActive={setActive} onMark={setMarking} streak={streak} />
      {flow}
    </>
  )
}

function Carousel({ kod, programs, hello, active, setActive, onMark, streak }: {
  kod: string
  programs: TodayProgram[]
  hello: string
  active: number
  setActive: (i: number) => void
  onMark: (p: TodayProgram) => void
  streak: ReactNode
}) {
  const scroller = useRef<HTMLDivElement>(null)
  const drag = useRef<{ x: number; left: number; moved: boolean } | null>(null)
  const firstOpen = Math.max(0, programs.findIndex((p) => !isDone(p)))
  const ordered = [...programs.slice(firstOpen), ...programs.slice(0, firstOpen)]
  const current = ordered[Math.min(active, ordered.length - 1)]
  const everythingDone = programs.every(isDone)

  // Karty mają ~88% szerokości, więc z boku widać kawałek następnej. Pozycję liczymy po kartach.
  function slides() {
    return Array.from(scroller.current?.children ?? []) as HTMLElement[]
  }

  function onScroll() {
    const el = scroller.current
    if (!el) return
    const list = slides()
    // Na końcu przewijania ostatnia karta nie dochodzi do lewej krawędzi.
    if (el.scrollLeft + el.clientWidth >= el.scrollWidth - 2) {
      if (active !== list.length - 1) setActive(list.length - 1)
      return
    }
    let idx = 0
    let best = Infinity
    list.forEach((c, i) => {
      const d = Math.abs(c.offsetLeft - list[0].offsetLeft - el.scrollLeft)
      if (d < best) { best = d; idx = i }
    })
    if (idx !== active) setActive(idx)
  }

  function goTo(i: number) {
    const el = scroller.current
    const list = slides()
    const target = list[Math.max(0, Math.min(ordered.length - 1, i))]
    if (el && target) el.scrollTo({ left: target.offsetLeft - list[0].offsetLeft, behavior: "smooth" })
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
    el.dataset.dragged = "1"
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

  const arrow = "flex h-10 w-10 items-center justify-center rounded-full border border-gray-200 text-gray-900 transition-colors hover:bg-gray-50 disabled:opacity-30"

  return (
    <section aria-label="Ćwiczenia na dziś" className="pt-8 lg:pt-0">
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="text-[16px] text-gray-600">{hello}</p>
          <h1 className="mt-1 text-[34px] font-semibold leading-[1.05] text-gray-900 lg:text-[48px]">
            {everythingDone ? "Na dziś zrobione" : `Dziś ${programs.length} ${plural(programs.length, "trening", "treningi", "treningów")}`}
          </h1>
        </div>
        <div className="hidden shrink-0 gap-2 pb-1 [@media(hover:hover)]:flex">
          <button type="button" onClick={() => goTo(active - 1)} disabled={active === 0} aria-label="Poprzedni trening" className={arrow}>
            <ChevronLeft size={18} />
          </button>
          <button type="button" onClick={() => goTo(active + 1)} disabled={active === ordered.length - 1} aria-label="Następny trening" className={arrow}>
            <ChevronRight size={18} />
          </button>
        </div>
      </div>

      <div
        ref={scroller}
        onScroll={onScroll}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={(e) => drag.current && onPointerUp(e)}
        onClickCapture={onClickCapture}
        onDragStart={(e) => e.preventDefault()}
        className={`-mx-5 mt-5 flex snap-x snap-mandatory scroll-px-5 gap-3 overflow-x-auto px-5 select-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden [@media(hover:hover)]:cursor-grab ${
          active < ordered.length - 1
            ? "lg:[mask-image:linear-gradient(to_right,black_calc(100%-88px),transparent)]"
            : "lg:[mask-image:linear-gradient(to_left,black_calc(100%-88px),transparent)]"
        }`}
      >
        {ordered.map((p, i) => (
          <div key={p.id} className="flex w-[88%] shrink-0 snap-start flex-col" aria-roledescription="slajd" aria-label={`${i + 1} z ${ordered.length}`}>
            <Photo p={p} className="aspect-[4/3] w-full rounded-[24px] sm:aspect-video" />
            {/* Z boku wystaje tylko zdjęcie następnego treningu — przecięty tytuł i przycisk wyglądałyby jak błąd. */}
            <div inert={i !== active} className={`flex flex-1 flex-col transition-opacity duration-200 ${i === active ? "" : "opacity-0"}`}>
              <h2 className="mt-4 text-[24px] font-semibold leading-[1.15] text-gray-900 lg:text-[28px]">{p.name}</h2>
              <Meta p={p} label={p.phase} />
              <div className="mt-auto"><Start kod={kod} p={p} onMark={() => onMark(p)} /></div>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-5 flex justify-center gap-2">
        {ordered.map((p, i) => (
          <button
            key={p.id}
            type="button"
            aria-current={i === active}
            aria-label={`Pokaż: ${p.name}`}
            onClick={() => goTo(i)}
            className={`h-2 rounded-full transition-all ${i === active ? "w-6 bg-navy-500" : "w-2 bg-gray-300"}`}
          />
        ))}
      </div>

      {streak}
      <Plan kod={kod} p={current} />
    </section>
  )
}

const doneCount = (p: TodayProgram) => p.items.filter((i) => p.doneIds.includes(i.id)).length
const isDone = (p: TodayProgram) => p.items.length > 0 && doneCount(p) === p.items.length

function Photo({ p, className }: { p: TodayProgram; className: string }) {
  if (!p.photo) return null
  return (
    <div className={`overflow-hidden bg-gray-100 ${className}`}>
      <ExerciseThumb ex={p.photo} iconSize={40} eager />
    </div>
  )
}

function Meta({ p, label }: { p: TodayProgram; label: string | null }) {
  const n = p.items.length
  const done = doneCount(p)
  return (
    <div className="mt-2.5 text-[16px] leading-[23px] text-gray-600">
      {label ? <p>{label}</p> : null}
      <p className="tabular-nums">
        {done > 0 && done < n ? `Zrobione ${done} z ${n} ćwiczeń` : `${n} ${exercisesWord(n)}, ${p.minutes} min`}
      </p>
    </div>
  )
}

function Start({ kod, p, onMark }: { kod: string; p: TodayProgram; onMark: () => void }) {
  const allDone = isDone(p)
  return (
    <div className="mt-5 flex gap-2.5 lg:max-w-md">
    <Link
      href={`/p/${kod}/program/${p.id}`}
      prefetch={false}
      onClick={() => (allDone ? clearQuickStart() : requestQuickStart(p.id))}
      className={`flex h-14 min-w-0 flex-1 items-center justify-center rounded-full text-[17px] font-semibold transition-colors ${
        allDone ? "border border-gray-300 bg-white text-gray-900 hover:bg-gray-50" : "bg-navy-500 text-white hover:bg-navy-600"
      }`}
    >
      {allDone ? "Zobacz ćwiczenia" : doneCount(p) === 0 ? "Ćwicz teraz" : "Ćwicz dalej"}
    </Link>
    {!allDone && p.items.length > 0 ? (
      <button type="button" onClick={onMark} className="h-14 shrink-0 rounded-full border border-gray-300 bg-white px-5 text-[16px] font-semibold text-gray-900 transition-colors hover:bg-gray-50">
        Już zrobione
      </button>
    ) : null}
    </div>
  )
}

function Plan({ kod, p }: { kod: string; p: TodayProgram }) {
  const done = new Set(p.doneIds)
  const href = `/p/${kod}/program/${p.id}`
  return (
    <div className="mt-4 max-lg:rounded-[24px] max-lg:bg-white max-lg:px-4 max-lg:pb-3 max-lg:pt-1 lg:mt-6">
      <ul className="divide-y divide-gray-200">
        {groupConsecutive(p.items).map((group) => {
          const target = group.find((i) => !done.has(i.id)) ?? group[0]
          return (
            <li key={group[0].id}>
              <ExerciseRow
                item={group[0]}
                count={group.length}
                done={group.every((i) => done.has(i.id))}
                href={href}
                onClick={() => requestExercise(target.id)}
              />
            </li>
          )
        })}
      </ul>
      <div className="mt-3 flex items-center justify-between gap-3">
      <Link href={href} prefetch={false} onClick={clearQuickStart} className="py-1 text-[16px] font-medium text-navy-600 hover:underline underline-offset-4">
        {p.phase ? "Opis programu i tej fazy" : "Opis programu"}
      </Link>
      {p.items.length > 0 ? <PrintLink kod={kod} programId={p.id} /> : null}
      </div>
    </div>
  )
}
