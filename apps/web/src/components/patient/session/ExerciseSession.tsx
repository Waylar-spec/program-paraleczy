"use client"
/* eslint-disable @next/next/no-img-element -- exercise media comes from several CDNs (Supabase, Physitrack, YouTube, Vimeo); plain <img> keeps onError fallbacks simple */

import { useEffect, useRef, useState } from "react"
import { Check, ListChecks } from "lucide-react"
import { BreathingPlayer } from "../BreathingPlayer"
import { TimedSessionCard } from "../TimedSessionCard"
import { VoiceCueButton, voiceUrlOf } from "../VoiceCueButton"
import { Watermark } from "../player/Watermark"
import { VasPainModal } from "../VasPainModal"
import { ExerciseFlagButton } from "@/components/feedback/ExerciseFlagButton"
import { DescriptionFormatter } from "./DescriptionFormatter"
import { ExerciseRow } from "./ExerciseRow"
import { ExerciseThumb } from "./ExerciseThumb"
import { CARD, LIST_CARD } from "../card"
import { BottomActionBar, Collapsible, PillButton, Prose, SectionTitle, TherapistNote, TopBar, useScrolledPast } from "./primitives"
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
          Zrobione
        </PillButton>
      ) : nextItem ? (
        <PillButton onClick={onNext}>
          Następne ćwiczenie
        </PillButton>
      ) : (
        <PillButton onClick={onClose}>Wróć do programu</PillButton>
      )}
    </BottomActionBar>
  )
  const nextSection = nextItem ? (
    <section className="mt-10">
      <SectionTitle>Następne</SectionTitle>
      <div className={`mt-3 ${LIST_CARD}`}><ExerciseRow item={nextItem} done={nextDone} onClick={onNext} /></div>
    </section>
  ) : null

  // Marsz, bieg, rower i porady: jeden układ — plan z programu, timer, kroki, opis.
  const kind = specialKind(ex)
  if (ex && kind) {
    return (
      <>
        {vasModal}
        {backBar}
        <div className="mx-auto max-w-2xl px-5 pb-28">
          <div className="-mx-5 h-[240px] w-[calc(100%+2.5rem)] overflow-hidden rounded-b-[32px] bg-gray-100">
            <ExerciseThumb ex={ex} iconSize={56} />
          </div>
          <h1 className="mt-6 text-[30px] font-semibold leading-[1.1] text-gray-900">{ex.name}</h1>
          <p className="mt-2 text-[16px] text-gray-600">
            {kind === "advice" && !item.reps ? "Porada" : formatParams(item) || ex.body_part}
          </p>

          <div className="mt-6 space-y-7">
            {item.notes ? <TherapistNote title="Twój plan od fizjoterapeuty">{item.notes}</TherapistNote> : null}
            <TimedSessionCard steps={ex.running_config?.steps} howTo={ex.running_config?.howTo} seconds={specialSeconds(item)} />
            {ex.description ? <div className={CARD}><DescriptionFormatter text={ex.description} /></div> : null}
            {kod ? <ExerciseFlagButton kod={kod} programItemId={item.id} exerciseName={ex.name} /> : null}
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
        className="w-full h-full flex items-center justify-center bg-navy-50"
      >
        <ListChecks size={40} className="text-navy-600" />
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
      {vasModal}
      {backBar}

      <div className="mx-auto max-w-2xl px-5 pb-28">
        {/* Filmy bywają poziome i pionowe, więc nie przycinamy ich — tło jest spokojne, szare. */}
        <div className="relative -mx-5 aspect-video w-[calc(100%+2.5rem)] overflow-hidden rounded-b-[32px] bg-gray-100">
          {media}
          {hasMedia && <Watermark />}
        </div>

        <div className="mt-6 flex items-baseline justify-between gap-3 text-[15px] text-gray-600">
          <p>Ćwiczenie {index + 1} z {total}</p>
          {isDone ? (
            <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700">
              <Check size={16} strokeWidth={2.8} aria-hidden /> Zrobione dziś
            </span>
          ) : null}
        </div>
        <h1 className="mt-1.5 text-[30px] font-semibold leading-[1.1] text-gray-900">{ex?.name}</h1>

        {stats.length > 0 ? (
          <dl className="mt-5 flex divide-x divide-gray-200">
            {stats.map((s) => (
              <div key={s.label} className="flex flex-col-reverse px-6 first:pl-0">
                <dt className="mt-1 text-[15px] text-gray-600">{s.label}</dt>
                <dd className={`font-brand text-[36px] font-semibold leading-none tracking-[-0.02em] tabular-nums ${s.live ? "text-navy-600" : "text-gray-900"}`}>{s.value}</dd>
              </div>
            ))}
          </dl>
        ) : null}

        {item.notes ? <div className="mt-6"><TherapistNote title="Wskazówka od fizjoterapeuty">{item.notes}</TherapistNote></div> : null}

        <div className="mt-6 flex flex-col gap-2.5">
          {onStartGuided ? <PillButton variant="outline" onClick={onStartGuided}>Ćwicz z prowadzeniem</PillButton> : null}
          {dur && !timerActive && !isDone ? (
            <PillButton variant="outline" onClick={startTimer}>{timerDone ? "Włącz timer jeszcze raz" : "Włącz timer"}</PillButton>
          ) : null}
          {ex && voiceUrlOf(ex) ? <VoiceCueButton url={voiceUrlOf(ex)!} /> : null}
        </div>

        {ex?.description ? (
          <section className="mt-10">
            <SectionTitle>Jak wykonać</SectionTitle>
            <div className={`mt-3 ${CARD}`}><DescriptionFormatter text={ex.description} /></div>
          </section>
        ) : null}

        {kod && ex ? (
          <div className="mt-8"><ExerciseFlagButton kod={kod} programItemId={item.id} exerciseName={ex.name} /></div>
        ) : null}

        {phaseInfo && (phaseInfo.goals || phaseInfo.rules) ? (
          <div className={`mt-8 ${LIST_CARD}`}>
            {phaseInfo.goals ? <Collapsible title="Cele tej fazy"><Prose>{phaseInfo.goals}</Prose></Collapsible> : null}
            {phaseInfo.rules ? <Collapsible title="Zasady tej fazy"><Prose>{phaseInfo.rules}</Prose></Collapsible> : null}
          </div>
        ) : null}

        {nextSection}
      </div>

      {bottomBar}
    </>
  )
}
