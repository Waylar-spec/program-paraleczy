"use client"

import type { ReactNode } from "react"
import { Clock, Dumbbell, Loader2, Play, Timer, Volume2, VolumeX, X } from "lucide-react"
import { Backdrop } from "./Backdrop"
import { BrandSplash } from "./BrandSplash"
import { exercisesWord } from "./format"
import { P } from "./theme"

export type IntroRow = { id: string; name: string; still: string | null; dose: string }

/** Before the start: what's coming, how long it takes, one big start button.
 * The start tap also unlocks audio on iOS, hence the brief "starting" state. */
export function PlayerIntro({
  rows,
  minutes,
  starting,
  autoTempo,
  onToggleAutoTempo,
  voiceOn,
  onToggleVoice,
  onStart,
  onClose,
}: {
  rows: IntroRow[]
  minutes: number
  starting: boolean
  /** Sets counted in reps run on the clock and move on by themselves. */
  autoTempo: boolean
  onToggleAutoTempo: () => void
  /** Spoken instructions; the choice is remembered on the phone. */
  voiceOn: boolean
  onToggleVoice: () => void
  onStart: () => void
  onClose: () => void
}) {
  return (
    <div className="fixed inset-0 z-[60] bg-black text-white flex flex-col">
      <Backdrop glow={0.13} />
      <BrandSplash />

      <div className="relative flex-1 overflow-y-auto overscroll-contain">
        <div className="max-w-md mx-auto w-full px-5 pb-36" style={{ paddingTop: "max(12px, env(safe-area-inset-top))" }}>
          <div className="flex items-center justify-between h-[62px]">
            <button
              type="button"
              onClick={onClose}
              aria-label="Zamknij"
              className="w-[38px] h-[38px] rounded-full flex items-center justify-center active:opacity-70"
              style={{ background: P.glass }}
            >
              <X size={16} strokeWidth={2.4} />
            </button>
          </div>

          <p className="mt-3 text-[10px] font-semibold uppercase tracking-[0.14em]" style={{ color: P.text2 }}>
            Trening z prowadzeniem
          </p>
          <h1 className="mt-2 text-[30px] font-semibold tracking-[-0.03em] leading-[1.1]">
            Gotowy na dzisiejszą sesję?
          </h1>

          <div className="mt-5 flex flex-wrap gap-2">
            <Chip><Clock size={14} /> ok. {minutes} min</Chip>
            <Chip><Dumbbell size={14} /> {rows.length} {exercisesWord(rows.length)}</Chip>
          </div>

          <div className="mt-5 space-y-2">
            <SwitchCard
              icon={voiceOn ? <Volume2 size={18} /> : <VolumeX size={18} />}
              title="Lektor"
              text={voiceOn
                ? "Podpowie, jak wykonać każde ćwiczenie. Włącz dźwięk w telefonie. Znasz już ćwiczenia? Możesz go wyłączyć."
                : "Bez instrukcji głosowych. Usłyszysz tylko gong na początku i końcu serii."}
              on={voiceOn}
              onToggle={onToggleVoice}
            />
            <SwitchCard
              icon={<Timer size={18} />}
              title="Sam przechodź dalej"
              text={autoTempo
                ? "Nie musisz nic klikać. Potrzebujesz więcej czasu? Dodasz 15 sekund albo zatrzymasz."
                : "Ćwiczysz we własnym tempie i po każdej serii klikasz „Seria zrobiona”."}
              on={autoTempo}
              onToggle={onToggleAutoTempo}
            />
          </div>

          <h2 className="mt-8 mb-3 text-[17px] font-semibold tracking-[-0.02em]">Plan treningu</h2>
          <ol className="space-y-2">
            {rows.map((r, i) => (
              <li key={r.id} className="flex items-center gap-3.5 rounded-[18px] p-3 pr-4" style={{ background: P.card }}>
                <div className="relative w-[52px] h-[52px] rounded-[11px] overflow-hidden shrink-0 flex items-center justify-center" style={{ background: P.thumb }}>
                  {r.still ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={r.still} alt="" loading="lazy" className="w-full h-full object-cover" />
                  ) : (
                    <Dumbbell size={20} className="text-white/25" />
                  )}
                  <span className="absolute left-1 top-1 min-w-[18px] h-[18px] px-1 rounded-full bg-black/70 text-[10.5px] font-semibold tabular-nums flex items-center justify-center">
                    {i + 1}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[11px] font-semibold tracking-[0.04em]" style={{ color: P.text2 }}>
                    {r.dose}
                  </p>
                  <p className="mt-1 text-[15.5px] font-semibold tracking-[-0.02em] leading-snug line-clamp-2">{r.name}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>

      <div
        className="absolute inset-x-0 bottom-0 px-5 pt-10"
        style={{
          paddingBottom: "max(20px, env(safe-area-inset-bottom))",
          background: "linear-gradient(to top, #000 55%, rgba(0,0,0,0))",
        }}
      >
        <div className="max-w-md mx-auto">
          <button
            type="button"
            onClick={onStart}
            disabled={starting}
            className="w-full h-[56px] rounded-full bg-white text-[#0b0b0c] text-[16px] font-semibold flex items-center justify-center gap-2 transition active:scale-[0.98] disabled:opacity-80"
          >
            {starting ? <Loader2 size={18} className="animate-spin" /> : <Play size={17} className="fill-current" />}
            Rozpocznij
          </button>
        </div>
      </div>
    </div>
  )
}

function SwitchCard({ icon, title, text, on, onToggle }: { icon: ReactNode; title: string; text: string; on: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={onToggle}
      className="w-full text-left rounded-[18px] p-4 flex items-center gap-3.5 active:opacity-80"
      style={{ background: P.card }}
    >
      <span className="w-10 h-10 rounded-full flex items-center justify-center shrink-0" style={{ background: "rgba(45,106,224,0.18)", color: P.accent }}>
        {icon}
      </span>
      <span className="flex-1 min-w-0">
        <span className="block text-[15px] font-semibold">{title}</span>
        <span className="block text-[13.5px] leading-[1.45] mt-1" style={{ color: P.text2 }}>{text}</span>
      </span>
      <span className="w-[46px] h-[28px] rounded-full p-[3px] shrink-0 transition-colors" style={{ background: on ? P.accent : "rgba(255,255,255,0.18)" }}>
        <span className={`block w-[22px] h-[22px] rounded-full bg-white transition-transform ${on ? "translate-x-[18px]" : ""}`} />
      </span>
    </button>
  )
}

function Chip({ children }: { children: ReactNode }) {
  return (
    <span className="h-9 px-3.5 rounded-full inline-flex items-center gap-1.5 text-[13.5px] font-medium" style={{ background: P.chip }}>
      {children}
    </span>
  )
}
