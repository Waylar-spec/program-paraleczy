"use client"

// Patient program screen, modelled on the Fizjofy session screen
// (app/lesson/[id].tsx): dark grid background, poster hero with a floating
// glass back button, kicker + big title + subtitle, a compact routine list,
// and a white "start" pill pinned at the bottom.

import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { Check, ChevronRight, Play } from "lucide-react"
import { toast } from "sonner"
import { logExercise } from "@/lib/actions/patient-portal"
import { WorkoutPlayer, isGuidedExercise } from "./WorkoutPlayer"
import { clearQuickStart, unlockPlayerAudio, wantsQuickStart } from "./player/quickStart"
import { PhaseHelp } from "./session/PhaseHelp"
import { ExerciseSession } from "./session/ExerciseSession"
import { ExerciseRow } from "./session/ExerciseRow"
import { ExerciseThumb } from "./session/ExerciseThumb"
import { AreaChips, MaterialsSection } from "./session/ProgramInfoSections"
import { BottomActionBar, C, DarkBackdrop, PillButton, TopBar, useScrolledPast } from "./session/primitives"
import {
  estimateMinutes, exOf, groupConsecutive, plural, specialKind,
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
  const listScroll = useRef(0)
  const scrolled = useScrolledPast(270)

  const items = program.patient_program_items
  const doneCount = items.filter((i) => done.has(i.id)).length
  const allDone = items.length > 0 && doneCount === items.length
  const guidedItems = items.filter(isGuidedExercise)
  const guidedUndone = guidedItems.filter((i) => !done.has(i.id))
  // Oddechówki, marsz i porady nie wchodzą do treningu prowadzonego — po nim prowadzimy do nich osobno.
  const soloUndone = items.find((i) => !isGuidedExercise(i) && !done.has(i.id)) ?? null

  // „Ćwicz teraz" na ekranie startowym otwiera program od razu w treningu.
  const [quick] = useState(() => wantsQuickStart(program.id))
  useEffect(clearQuickStart, [])
  const [guided, setGuided] = useState<ExerciseItem[] | null>(quick && guidedUndone.length > 0 ? guidedUndone : null)
  const [active, setActive] = useState<ExerciseItem | null>(quick && guidedUndone.length === 0 ? soloUndone : null)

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
  const heroEx = items.map(exOf).find((e) => e && !specialKind(e) && (e.thumbnail_url || e.animated_gif_url || e.video_url)) ?? null
  const areas = [...new Set(items.map((i) => exOf(i)?.body_part?.trim()).filter((b): b is string => !!b))]
  const kicker = phaseInfo
    ? [phaseInfo.protocolName, phaseInfo.name].filter(Boolean).join(" · ")
    : "Program"
  const pct = items.length ? Math.round((doneCount / items.length) * 100) : 0
  const hasBar = guidedItems.length > 0 || !!soloUndone

  return (
    <>
      <DarkBackdrop />

      <TopBar title={program.name} solid={scrolled} back={{ label: "Wróć do programów", href: `/p/${kod}` }} />

      <div className={`relative mx-auto max-w-[480px] lg:max-w-[720px] lg:pt-6 ${hasBar ? "pb-[104px]" : "pb-8"}`}>
        {/* Hero */}
        <div className="relative h-[330px] overflow-hidden bg-[#121524]">
          {heroEx ? (
            <ExerciseThumb ex={heroEx} iconSize={40} />
          ) : (
            <div
              className="w-full h-full"
              style={{ background: `radial-gradient(120% 80% at 70% 20%, rgba(45,106,224,0.28), transparent 60%), ${C.cardAlt}` }}
            />
          )}
          <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-black/45 to-transparent pointer-events-none" />
          <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-b from-transparent to-[#0d0f1a] pointer-events-none" />
        </div>

        {/* Head */}
        <div className="px-5 pt-[18px]">
          <p className="text-[13px] text-[#9a9a9a] truncate">{kicker}</p>
          {phaseInfo ? <div className="mt-3"><PhaseHelp phase={phaseInfo} /></div> : null}
          <h1 className="mt-3 mb-2.5 text-[33px] leading-[36px] font-medium tracking-[-1.2px] text-white">
            {program.name}
          </h1>
          <p className="text-[20px] tracking-[-0.4px] text-[#8a8a8a]">
            {items.length} {plural(items.length, "ćwiczenie", "ćwiczenia", "ćwiczeń")} • {minutes} min
            {program.sessions_per_week ? ` • ${program.sessions_per_week}× w tygodniu` : " • codziennie"}
          </p>

          {items.length > 0 ? (
            <div className="mt-6" aria-label={`Postęp dzisiaj: ${doneCount} z ${items.length}`}>
              <div className="flex items-center justify-between">
                {allDone ? (
                  <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#4ADE80]">
                    <Check size={14} strokeWidth={3} /> Dziś zrobione
                  </span>
                ) : (
                  <span className="text-[13px] text-[#9a9a9a]">Dzisiaj</span>
                )}
                <span className="text-[13px] font-semibold text-white tabular-nums">
                  {doneCount}<span className="text-[#6a6a6a]"> / {items.length}</span>
                </span>
              </div>
              <div className="mt-2.5 h-[3px] rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full transition-[width] duration-500"
                  style={{ width: `${pct}%`, backgroundColor: allDone ? C.success : "#fff" }}
                />
              </div>
            </div>
          ) : null}
        </div>

        {/* Routine */}
        <div className="px-5 pt-5">
          {groups.length === 0 ? (
            <p className="py-6 text-[14px] text-[#888]">Fizjoterapeuta nie dodał jeszcze ćwiczeń do tego programu.</p>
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
          {guidedUndone.length === 0 && soloUndone ? (
            <PillButton onClick={() => open(soloUndone)}>
              <span className="truncate">Teraz: {exOf(soloUndone)?.name}</span> <ChevronRight size={18} className="shrink-0" />
            </PillButton>
          ) : (
            <PillButton onClick={() => startGuided(guidedUndone.length > 0 ? guidedUndone : guidedItems)}>
              <Play size={15} className="fill-black" />
              {guidedUndone.length > 0 && guidedUndone.length < guidedItems.length
                ? `Kontynuuj · zostało ${guidedUndone.length}`
                : allDone || guidedUndone.length === 0 ? "Powtórz trening" : "Rozpocznij trening"}
            </PillButton>
          )}
        </BottomActionBar>
      ) : null}
    </>
  )
}
