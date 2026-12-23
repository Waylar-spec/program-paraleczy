"use client"

// Ekran programu: zdjęcie, nazwa, plan ćwiczeń i przycisk startu przyklejony na dole.

import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { toast } from "sonner"
import { logExercise } from "@/lib/actions/patient-portal"
import { MarkDoneFlow } from "./MarkDoneFlow"
import { WorkoutPlayer, isGuidedExercise } from "./WorkoutPlayer"
import { clearQuickStart, unlockPlayerAudio, wantsExercise, wantsQuickStart } from "./player/quickStart"
import { PhaseHelp } from "./session/PhaseHelp"
import { ExerciseSession } from "./session/ExerciseSession"
import { ExerciseRow } from "./session/ExerciseRow"
import { ExerciseThumb } from "./session/ExerciseThumb"
import { AreaChips, MaterialsSection } from "./session/ProgramInfoSections"
import { nameWithoutPhase } from "./home/format"
import { photoExercise } from "./home/photo"
import { LIST_CARD } from "./card"
import { BottomActionBar, PillButton, PrintLink, TopBar, useScrolledPast } from "./session/primitives"
import {
  estimateMinutes, exOf, groupConsecutive, plural,
  type ExerciseItem, type PhaseInfo, type Program,
} from "./session/model"

interface Props {
  program: Program
  patientName: string
  kod: string
  doneTodayIds: string[]
  phaseInfo?: PhaseInfo
  /** Prośba o łatwiejszy etap na ekranie końca sesji (program bieżącej fazy protokołu). */
  easier?: { patientProtocolId: string; firstPhase: boolean; pendingSince: string | null } | null
}

export function PatientProgramView({ program, kod, doneTodayIds, phaseInfo, easier }: Props) {
  const [done, setDone] = useState<Set<string>>(new Set(doneTodayIds))
  const [marking, setMarking] = useState(false)
  const listScroll = useRef(0)
  const scrolled = useScrolledPast(270)

  const items = program.patient_program_items
  const doneCount = items.filter((i) => done.has(i.id)).length
  const allDone = items.length > 0 && doneCount === items.length
  const guidedItems = items.filter(isGuidedExercise)
  const guidedUndone = guidedItems.filter((i) => !done.has(i.id))
  // Marsz, bieg i porady nie wchodzą do treningu prowadzonego — po nim prowadzimy do nich osobno.
  const soloUndone = items.find((i) => !isGuidedExercise(i) && !done.has(i.id)) ?? null

  // „Ćwicz teraz" na ekranie startowym otwiera program od razu w treningu.
  const [quick] = useState(() => wantsQuickStart(program.id))
  useEffect(clearQuickStart, [])
  const [guided, setGuided] = useState<ExerciseItem[] | null>(quick && guidedUndone.length > 0 ? guidedUndone : null)
  const [active, setActive] = useState<ExerciseItem | null>(() =>
    quick && guidedUndone.length === 0 ? soloUndone : items.find((i) => wantsExercise(i.id)) ?? null,
  )

  // Exercise and list are separate "pages" of one route: start each exercise
  // at the top, and come back to where the patient was in the list.
  const view = guided ? "guided" : active ? active.id : "list"
  useLayoutEffect(() => {
    window.scrollTo(0, view === "list" ? listScroll.current : 0)
  }, [view])

  function open(item: ExerciseItem) {
    if (!active && !guided) listScroll.current = window.scrollY
    setActive(item)
  }

  function startGuided(list: ExerciseItem[]) {
    unlockPlayerAudio()
    if (!active && !guided) listScroll.current = window.scrollY
    setActive(null)
    setGuided(list)
  }

  async function handleMark(item: ExerciseItem, pain: number | null = null, silent = false) {
    if (done.has(item.id)) return
    const next = new Set(done)
    next.add(item.id)
    setDone(next)
    try {
      await logExercise({
        kod,
        programId: program.id,
        programItemId: item.id,
        completedSets: item.sets ?? 1,
        completedReps: item.reps,
        painAfter: pain,
      })
      if (!silent) toast.success("Ćwiczenie zaliczone!")
    } catch {
      next.delete(item.id)
      setDone(new Set(next))
      toast.error("Błąd zapisu")
    }
  }

  if (guided) {
    return (
      <WorkoutPlayer
        items={guided}
        onExerciseDone={(itemId, pain) => {
          const it = items.find((i) => i.id === itemId)
          if (it) return handleMark(it, pain, true)
        }}
        onClose={() => setGuided(null)}
        kod={kod}
        programId={program.id}
        easier={easier ?? null}
      />
    )
  }

  if (active) {
    const idx = items.findIndex((i) => i.id === active.id)
    const nextItem = items[idx + 1] ?? null
    const isLastUndone = items.filter((i) => !done.has(i.id) && i.id !== active.id).length === 0
    return (
      <ExerciseSession
        key={active.id}
        item={active}
        index={idx}
        total={items.length}
        isDone={done.has(active.id)}
        onMark={(pain) => handleMark(active, pain)}
        onClose={() => setActive(null)}
        onNext={() => setActive(nextItem)}
        nextItem={nextItem}
        nextDone={!!nextItem && done.has(nextItem.id)}
        showVasOnComplete={isLastUndone}
        phaseInfo={phaseInfo}
        onStartGuided={isGuidedExercise(active) ? () => startGuided([active]) : undefined}
        kod={kod}
      />
    )
  }

  const groups = groupConsecutive(items)
  const minutes = estimateMinutes(items)
  const photo = photoExercise(program.name, items.map(exOf))
  const areas = [...new Set(items.map((i) => exOf(i)?.body_part?.trim()).filter((b): b is string => !!b))]
  const hasBar = guidedItems.length > 0 || !!soloUndone

  return (
    <>
      <TopBar
        title={program.name}
        solid={scrolled}
        back={{ label: "Wróć na start", href: `/p/${kod}` }}
        action={items.length > 0 ? <PrintLink kod={kod} programId={program.id} round /> : null}
      />

      <div className={`mx-auto max-w-2xl px-5 ${hasBar ? "pb-28" : "pb-10"}`}>
        {photo ? (
          <div className="-mx-5 aspect-[4/3] max-h-[44vh] w-[calc(100%+2.5rem)] overflow-hidden rounded-b-[32px] bg-gray-100 sm:aspect-video">
            <ExerciseThumb ex={photo} iconSize={40} eager />
          </div>
        ) : (
          <div className="h-16" />
        )}

        <h1 className="mt-6 text-[32px] font-semibold leading-[1.08] text-gray-900 lg:text-[40px]">{nameWithoutPhase(program.name, phaseInfo?.name)}</h1>
        {phaseInfo ? <p className="mt-2 text-[16px] leading-[23px] text-gray-600">{phaseInfo.name}</p> : null}
        <p className="mt-2 text-[16px] leading-[23px] text-gray-600 tabular-nums">
          {items.length} {plural(items.length, "ćwiczenie", "ćwiczenia", "ćwiczeń")}, {minutes} min,{" "}
          {program.sessions_per_week && program.sessions_per_week < 7 ? `${program.sessions_per_week} razy w tygodniu` : "codziennie"}
        </p>
        {phaseInfo ? <div className="mt-4"><PhaseHelp phase={phaseInfo} /></div> : null}

        {doneCount > 0 ? (
          <div className="mt-6">
            <p className={`text-[16px] font-medium ${allDone ? "text-emerald-700" : "text-gray-900"}`}>
              {allDone ? "Na dziś wszystko zrobione" : `Dziś zrobione ${doneCount} z ${items.length}`}
            </p>
            {!allDone ? (
              <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-gray-200" aria-hidden>
                <div className="h-full rounded-full bg-navy-500 transition-[width] duration-500" style={{ width: `${Math.round((doneCount / items.length) * 100)}%` }} />
              </div>
            ) : null}
          </div>
        ) : null}

        <div className={`mt-6 ${LIST_CARD}`}>
          {groups.length === 0 ? (
            <p className="py-6 text-[16px] text-gray-600">Fizjoterapeuta nie dodał jeszcze ćwiczeń do tego programu.</p>
          ) : (
            groups.map((group) => {
              const firstUndone = group.find((i) => !done.has(i.id)) ?? group[0]
              return (
                <ExerciseRow
                  key={group[0].id}
                  item={group[0]}
                  count={group.length}
                  done={group.every((i) => done.has(i.id))}
                  onClick={() => open(firstUndone)}
                />
              )
            })
          )}
        </div>

        <AreaChips areas={areas} />
        <MaterialsSection content={program.patient_program_content} />
      </div>

      {hasBar ? (
        <BottomActionBar>
          <div className="flex gap-2.5">
          <div className="min-w-0 flex-1">
          {guidedUndone.length === 0 && soloUndone ? (
            <PillButton onClick={() => open(soloUndone)}>
              <span className="truncate">Teraz: {exOf(soloUndone)?.name}</span>
            </PillButton>
          ) : (
            <PillButton onClick={() => startGuided(guidedUndone.length > 0 ? guidedUndone : guidedItems)}>
              {guidedUndone.length > 0 && guidedUndone.length < guidedItems.length
                ? "Ćwicz dalej"
                : allDone || guidedUndone.length === 0 ? "Powtórz trening" : "Ćwicz teraz"}
            </PillButton>
          )}
          </div>
          {!allDone && program.status === "active" ? (
            <button type="button" onClick={() => setMarking(true)} className="h-14 shrink-0 rounded-full border border-gray-300 bg-white px-5 text-[16px] font-semibold text-gray-900 transition-colors hover:bg-gray-50">
              Już zrobione
            </button>
          ) : null}
          </div>
        </BottomActionBar>
      ) : null}
      {marking ? (
        <MarkDoneFlow
          kod={kod}
          programId={program.id}
          left={items.length - doneCount}
          onSaved={() => setDone(new Set(items.map((i) => i.id)))}
          onClose={() => setMarking(false)}
        />
      ) : null}
    </>
  )
}
