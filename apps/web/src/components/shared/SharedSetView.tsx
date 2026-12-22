"use client"

// Zestaw z wydruku otwarty kodem QR: ten sam trening co w aplikacji pacjenta,
// ale bez konta — nic się nie zapisuje.

import { useLayoutEffect, useRef, useState } from "react"
import Link from "next/link"
import { WorkoutPlayer, isGuidedExercise } from "@/components/patient/WorkoutPlayer"
import { unlockPlayerAudio } from "@/components/patient/player/quickStart"
import { ExerciseSession } from "@/components/patient/session/ExerciseSession"
import { ExerciseRow } from "@/components/patient/session/ExerciseRow"
import { ExerciseThumb } from "@/components/patient/session/ExerciseThumb"
import { MaterialsSection } from "@/components/patient/session/ProgramInfoSections"
import { PhaseHelp } from "@/components/patient/session/PhaseHelp"
import { LIST_CARD } from "@/components/patient/card"
import { BottomActionBar, PillButton } from "@/components/patient/session/primitives"
import { estimateMinutes, exOf, plural, type ExerciseItem, type PhaseInfo } from "@/components/patient/session/model"
import { photoExercise } from "@/components/patient/home/photo"
import type { SharedSet } from "@/lib/shared-set"

export function SharedSetView({ set, phase }: { set: SharedSet; phase: PhaseInfo }) {
  const { items } = set
  const [done, setDone] = useState<Set<string>>(new Set())
  const [active, setActive] = useState<ExerciseItem | null>(null)
  const [guided, setGuided] = useState<ExerciseItem[] | null>(null)
  const listScroll = useRef(0)

  const view = guided ? "guided" : active ? active.id : "list"
  useLayoutEffect(() => {
    window.scrollTo(0, view === "list" ? listScroll.current : 0)
  }, [view])

  const mark = (id: string) => setDone((prev) => new Set(prev).add(id))
  const start = (list: ExerciseItem[]) => {
    unlockPlayerAudio()
    if (view === "list") listScroll.current = window.scrollY
    setActive(null)
    setGuided(list)
  }
  const open = (item: ExerciseItem) => {
    if (view === "list") listScroll.current = window.scrollY
    setActive(item)
  }

  if (guided) return <WorkoutPlayer items={guided} onExerciseDone={mark} onClose={() => setGuided(null)} />

  if (active) {
    const idx = items.findIndex((i) => i.id === active.id)
    const next = items[idx + 1] ?? null
    return (
      <div className="min-h-screen bg-gray-50">
      <ExerciseSession
        key={active.id}
        item={active}
        index={idx}
        total={items.length}
        isDone={done.has(active.id)}
        onMark={() => mark(active.id)}
        onClose={() => setActive(null)}
        onNext={() => setActive(next)}
        nextItem={next}
        nextDone={!!next && done.has(next.id)}
        showVasOnComplete={false}
        phaseInfo={phase}
        onStartGuided={isGuidedExercise(active) ? () => start([active]) : undefined}
      />
      </div>
    )
  }

  const guidedItems = items.filter(isGuidedExercise)
  const photo = photoExercise(set.name, items.map(exOf))
  return (
    <div className="min-h-screen bg-gray-50">
    <main className={`mx-auto w-full max-w-2xl px-5 ${guidedItems.length > 0 ? "pb-32" : "pb-10"}`}>
      {photo ? (
        <div className="-mx-5 aspect-[4/3] max-h-[44vh] w-[calc(100%+2.5rem)] overflow-hidden rounded-b-[32px] bg-gray-100 sm:aspect-video">
          <ExerciseThumb ex={photo} iconSize={40} eager />
        </div>
      ) : null}
      <h1 className="mt-6 text-[32px] font-semibold leading-[1.08] text-gray-900">{phase?.protocolName ?? set.name}</h1>
      {phase ? <p className="mt-2 text-[16px] leading-[23px] text-gray-600">{phase.name}</p> : null}
      <p className="mt-2 text-[16px] leading-[23px] text-gray-600">
        {items.length} {plural(items.length, "ćwiczenie", "ćwiczenia", "ćwiczeń")}, {estimateMinutes(items)} min,{" "}
        {set.sessions_per_week && set.sessions_per_week < 7 ? `${set.sessions_per_week} razy w tygodniu` : "codziennie"}
      </p>
      {phase ? <div className="mt-4"><PhaseHelp phase={phase} /></div> : null}
      {!phase && set.description ? <p className="mt-4 whitespace-pre-line text-[16px] leading-[25px] text-gray-700">{set.description}</p> : null}

      <div className={`mt-6 ${LIST_CARD}`}>
        {items.map((item) => <ExerciseRow key={item.id} item={item} done={done.has(item.id)} onClick={() => open(item)} />)}
      </div>

      <MaterialsSection content={set.content} />

      <p className="mt-10 text-[15px] leading-[23px] text-gray-600">
        Na tej stronie nic się nie zapisuje. Masz swój kod od fizjoterapeuty?{" "}
        <Link href="/p" className="font-medium text-navy-600 hover:underline">Wejdź do aplikacji</Link>
      </p>

      {guidedItems.length > 0 ? (
        <BottomActionBar><PillButton onClick={() => start(guidedItems)}>Ćwicz teraz</PillButton></BottomActionBar>
      ) : null}
    </main>
    </div>
  )
}
