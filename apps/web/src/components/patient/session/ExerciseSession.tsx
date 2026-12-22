"use client"
/* eslint-disable @next/next/no-img-element -- exercise media comes from several CDNs (Supabase, Physitrack, YouTube, Vimeo); plain <img> keeps onError fallbacks simple */

import { useEffect, useRef, useState } from "react"
import { Check, ChevronRight, Clock, ListChecks, Play, RotateCcw, ShieldCheck, Target } from "lucide-react"
import { BreathingPlayer } from "../BreathingPlayer"
import { TimedSessionCard } from "../TimedSessionCard"
import { VoiceCueButton, voiceUrlOf } from "../VoiceCueButton"
import { Watermark } from "../player/Watermark"
import { VasPainModal } from "../VasPainModal"
import { ExerciseFlagButton } from "@/components/feedback/ExerciseFlagButton"
import { DescriptionFormatter } from "./DescriptionFormatter"
import { ExerciseRow } from "./ExerciseRow"
import { ExerciseThumb } from "./ExerciseThumb"
import { BottomActionBar, Collapsible, DarkBackdrop, PillButton, Prose, SectionTitle, TopBar, useScrolledPast } from "./primitives"
import { exOf, formatParams, specialKind, specialSeconds, type ExerciseItem, type PhaseInfo } from "./model"

interface Props {
  item: ExerciseItem
  /** 0-based position in the program, for "Ćwiczenie 3 z 12". */
  index: number
  total: number
  isDone: boolean
  onMark: (pain: number | null) => void
  onClose: () => void
  onNext: () => void
  nextItem: ExerciseItem | null
  nextDone: boolean
  showVasOnComplete: boolean
  phaseInfo?: PhaseInfo
  onStartGuided?: () => void
  /** Patient access code: enables the "Zgłoś" flag button (bolesne / za trudne / …). */
  kod?: string
}

function getEmbedUrl(url: string): string | null {
  const yt = url.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/)
  if (yt) return `https://www.youtube.com/embed/${yt[1]}?rel=0&autoplay=1&mute=1`
  const vi = url.match(/vimeo\.com\/(?:video\/)?(\d+)/)
  if (vi) return `https://player.vimeo.com/video/${vi[1]}?autoplay=1&muted=1&dnt=1`
  return null
}

const clock = (sec: number) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`

export function ExerciseSession({
  item, index, total, isDone, onMark, onClose, onNext, nextItem, nextDone, showVasOnComplete, phaseInfo, onStartGuided, kod,
}: Props) {
  const [timerActive, setTimerActive] = useState(false)
  const [timeLeft, setTimeLeft] = useState(item.duration_seconds ?? 0)
  const [timerDone, setTimerDone] = useState(false)
  const [showVas, setShowVas] = useState(false)
  const [mediaError, setMediaError] = useState(false)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const ex = exOf(item)
  const scrolled = useScrolledPast(200)

  useEffect(() => {
    return () => {
      if (intervalRef.current !== null) clearInterval(intervalRef.current)
    }
  }, [])

  // Breathing has its own full-screen player.
  if (ex?.exercise_type === "breathing") {
    return (
      <BreathingPlayer
        item={item}
        exercise={ex}
        isDone={isDone}
        onMark={() => onMark(null)}
        onClose={onClose}
        onNext={onNext}
        hasNext={!!nextItem}
      />
    )
  }

  const backBar = <TopBar title={ex?.name ?? ""} solid={scrolled} back={{ label: "Wróć do listy", onClick: onClose }} />

  const complete = () => (showVasOnComplete ? setShowVas(true) : onMark(null))
  const vasModal = showVas ? <VasPainModal onSubmit={(pain) => { setShowVas(false); onMark(pain) }} /> : null
  const bottomBar = (
    <BottomActionBar>
      {!isDone ? (
        <PillButton onClick={complete}>
          <Check size={18} strokeWidth={2.6} /> Zrobione
        </PillButton>
      ) : nextItem ? (
        <PillButton onClick={onNext}>
          Następne ćwiczenie <ChevronRight size={18} />
        </PillButton>
      ) : (
        <PillButton onClick={onClose}>Wróć do programu</PillButton>
      )}
    </BottomActionBar>
  )
  const nextSection = nextItem ? (
    <section className="mt-9">
      <SectionTitle title="Następne" />
      <div className="px-5 mt-2">
        <ExerciseRow item={nextItem} done={nextDone} onClick={onNext} />
      </div>
    </section>
  ) : null

  // Marsz, bieg, rower i porady: jeden układ — plan z programu, timer, kroki, opis.
  const kind = specialKind(ex)
  if (ex && kind) {
    return (
      <>
        <DarkBackdrop />
        {vasModal}
        {backBar}
        <div className="relative mx-auto max-w-[480px] pb-[112px]">
          <div className="relative h-[220px] overflow-hidden">
            <ExerciseThumb ex={ex} iconSize={44} />
            <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-[#0d0f1a]" />
          </div>
          <div className="px-5 pt-2">
            <p className="text-[13px] text-[#9a9a9a]">{kind === "advice" ? "Porada" : "Aktywność"} · {index + 1} z {total}</p>
            <h1 className="mt-3 text-[28px] leading-[32px] font-medium tracking-[-1px] text-white">{ex.name}</h1>
            <p className="mt-2 text-[17px] tracking-[-0.3px] text-[#8a8a8a]">
              {[ex.body_part, kind === "advice" && !item.reps ? null : formatParams(item)].filter(Boolean).join(" · ")}
            </p>

            {item.notes ? (
              <div className="mt-6 rounded-[14px] bg-[#171a2b] border-l-2 border-[#2d6ae0] px-4 py-3.5">
                <p className="text-[13px] font-semibold text-[#9a9a9a]">Twój plan od fizjoterapeuty</p>
                <p className="mt-1.5 text-[15px] leading-[23px] text-white/90 whitespace-pre-line">{item.notes}</p>
              </div>
            ) : null}

            <div className="mt-6 empty:hidden">
              <TimedSessionCard
                steps={ex.running_config?.steps}
                howTo={ex.running_config?.howTo}
                color={ex.running_config?.color}
                seconds={specialSeconds(item)}
              />
            </div>

            {ex.description ? <div className="mt-7"><DescriptionFormatter text={ex.description} /></div> : null}
            {kod ? (
              <div className="mt-7 flex justify-center">
                <ExerciseFlagButton kod={kod} programItemId={item.id} exerciseName={ex.name} appearance="pill" />
              </div>
            ) : null}
          </div>
          {nextSection}
        </div>
        {bottomBar}
      </>
    )
  }

  function startTimer() {
    if (intervalRef.current !== null) clearInterval(intervalRef.current)
    setTimerActive(true)
    setTimerDone(false)
    setTimeLeft(item.duration_seconds ?? 0)
    intervalRef.current = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          if (intervalRef.current !== null) clearInterval(intervalRef.current)
          intervalRef.current = null
          setTimerActive(false)
          setTimerDone(true)
          return 0
        }
        return t - 1
      })
    }, 1000)
  }

  const embedUrl = ex?.video_url ? getEmbedUrl(ex.video_url) : null
  const directMp4 = !!ex?.video_url && !embedUrl && ex.video_url.includes(".mp4")
  const gif = ex?.animated_gif_url ?? null
  const gifIsVideo = !!gif && /\.(mp4|webm)(\?|$)/i.test(gif)
  const hasMedia = !mediaError && (!!embedUrl || directMp4 || !!gif)

  // Autoplaying footage starts muted. A computer lets it play with sound, and it
  // would talk over the voice instruction (phones block that on their own).
  let media: React.ReactNode
  if (!hasMedia) {
    media = ex?.thumbnail_url && !mediaError ? (
      <img src={ex.thumbnail_url} alt="" className="w-full h-full object-cover" onError={() => setMediaError(true)} />
    ) : (
      <div
        className="w-full h-full flex items-center justify-center"
        style={{ background: "radial-gradient(circle at 50% 60%, rgba(45,106,224,0.18), transparent 60%), #141727" }}
      >
        <span className="w-16 h-16 rounded-full bg-white/[0.06] flex items-center justify-center">
          <ListChecks size={26} className="text-white/60" />
        </span>
      </div>
    )
  } else if (embedUrl) {
    media = <iframe src={embedUrl} title={ex?.name ?? "Wideo"} className="w-full h-full" allowFullScreen allow="autoplay; encrypted-media" />
  } else if (directMp4) {
    media = <video src={ex!.video_url!} className="w-full h-full object-contain" controls muted playsInline autoPlay loop onError={() => setMediaError(true)} />
  } else if (gifIsVideo) {
    media = gif!.includes("/loops/") ? (
      // Silent demonstration loop (own recordings): repeat it, no controls.
      <video src={gif!} className="w-full h-full object-contain" muted playsInline autoPlay loop onError={() => setMediaError(true)} />
    ) : (
      <video src={gif!} className="w-full h-full object-contain" controls muted playsInline autoPlay onError={() => setMediaError(true)} />
    )
  } else {
    media = <img src={gif!} alt={ex?.name ?? ""} className="w-full h-full object-contain" onError={() => setMediaError(true)} />
  }

  const dur = item.duration_seconds && item.duration_seconds > 0 ? item.duration_seconds : null
  const stats: { value: string; label: string; live?: boolean }[] = []
  if (item.sets) stats.push({ value: String(item.sets), label: item.sets === 1 ? "seria" : item.sets < 5 ? "serie" : "serii" })
  if (item.reps) stats.push({ value: String(item.reps), label: "powtórzeń" })
  if (dur) {
    stats.push({
      value: timerActive ? clock(timeLeft) : timerDone ? "✓" : dur >= 60 ? clock(dur) : String(dur),
      label: dur >= 60 ? "min" : "sekund",
      live: timerActive,
    })
  }

  return (
    <>
      <DarkBackdrop />
      {vasModal}
      {backBar}

      <div className="relative mx-auto max-w-[480px] pb-[112px]">
        <div className={`relative w-full h-[300px] overflow-hidden ${hasMedia ? "bg-black" : ""}`}>
          {media}
          {hasMedia && <Watermark />}
          {!hasMedia ? <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-[#0d0f1a] pointer-events-none" /> : null}
        </div>

        <div className="px-5 pt-5">
          <div className="flex items-center justify-between gap-3">
            <p className="text-[13px] text-[#9a9a9a]">Ćwiczenie {index + 1} z {total}</p>
            {isDone ? (
              <span className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#4ADE80]">
                <Check size={13} strokeWidth={3} /> Zrobione dziś
              </span>
            ) : null}
          </div>
          <h1 className="mt-3 text-[28px] leading-[32px] font-medium tracking-[-1px] text-white">{ex?.name}</h1>
          {ex?.body_part ? <p className="mt-2 text-[17px] tracking-[-0.3px] text-[#8a8a8a]">{ex.body_part}</p> : null}

          {stats.length > 0 ? (
            <div className="mt-6 flex gap-2.5">
              {stats.map((s) => (
                <div key={s.label} className="flex-1 rounded-[14px] bg-[#171a2b] px-3 py-3.5 text-center">
                  <p className={`text-[26px] leading-none font-semibold tabular-nums tracking-[-0.5px] ${s.live ? "text-[#4ADE80]" : "text-white"}`}>
                    {s.value}
                  </p>
                  <p className="mt-1.5 text-[12px] text-[#888]">{s.label}</p>
                </div>
              ))}
            </div>
          ) : null}

          <div className="mt-3 flex flex-col gap-2.5">
            {ex && voiceUrlOf(ex) ? (
              <div className="[&_button]:h-[46px] [&_button]:rounded-full [&_button]:bg-[#222639] [&_button]:text-white [&_button:hover]:bg-[#2c2c2c]">
                <VoiceCueButton url={voiceUrlOf(ex)!} />
              </div>
            ) : null}
            {dur && !timerActive && !isDone ? (
              <PillButton variant="dark" height={46} onClick={startTimer} className="text-[14px] font-medium">
                {timerDone ? <><RotateCcw size={15} /> Ponów timer</> : <><Clock size={15} /> Uruchom timer</>}
              </PillButton>
            ) : null}
            {onStartGuided ? (
              <PillButton variant="dark" height={46} onClick={onStartGuided} className="text-[14px] font-medium">
                <Play size={14} className="fill-white" /> Ćwicz z prowadzeniem
              </PillButton>
            ) : null}
            {kod && ex ? (
              <div className="flex justify-center pt-1">
                <ExerciseFlagButton kod={kod} programItemId={item.id} exerciseName={ex.name} appearance="pill" />
              </div>
            ) : null}
          </div>
        </div>

        {ex?.description ? (
          <section className="mt-9">
            <SectionTitle title="Jak wykonać" />
            <div className="px-5 mt-4">
              <DescriptionFormatter text={ex.description} />
            </div>
          </section>
        ) : null}

        {item.notes ? (
          <div className="mx-5 mt-7 rounded-[14px] bg-[#171a2b] border-l-2 border-[#2d6ae0] px-4 py-3.5">
            <p className="text-[10px] font-semibold uppercase tracking-[1.4px] text-[#888]">Wskazówka od fizjoterapeuty</p>
            <p className="mt-1.5 text-[14.5px] leading-[21px] text-white/90 whitespace-pre-line">{item.notes}</p>
          </div>
        ) : null}

        {phaseInfo && (phaseInfo.goals || phaseInfo.rules) ? (
          <div className="px-5 mt-7 space-y-2.5">
            {phaseInfo.goals ? (
              <Collapsible icon={Target} title="Cele fazy" subtitle={phaseInfo.name}>
                <Prose>{phaseInfo.goals}</Prose>
              </Collapsible>
            ) : null}
            {phaseInfo.rules ? (
              <Collapsible icon={ShieldCheck} title="Zasady fazy" iconColor="#2d6ae0">
                <Prose>{phaseInfo.rules}</Prose>
              </Collapsible>
            ) : null}
          </div>
        ) : null}

        {nextSection}
      </div>

      {bottomBar}
    </>
  )
}
