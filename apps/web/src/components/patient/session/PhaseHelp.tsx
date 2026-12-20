"use client"

import { useEffect, useState, useSyncExternalStore } from "react"
import { BookOpen, Compass, Flag, HelpCircle, ShieldCheck, Target, X } from "lucide-react"
import { phaseCriteria } from "@/lib/analytics/phase-rules"
import { Prose } from "./primitives"
import { plural, type PhaseInfo } from "./model"

const SEEN_KEY = "pl-phase-help-seen"
const onStorage = (cb: () => void) => { window.addEventListener("storage", cb); return () => window.removeEventListener("storage", cb) }
const readSeen = () => { try { return localStorage.getItem(SEEN_KEY) === "1" } catch { return true } }

/**
 * Pigułka „Po co ta faza?” pod nazwą fazy na początku programu (jedyne miejsce z opisem fazy).
 * Przy pierwszym wejściu delikatnie pulsuje z kropką „nowe”, aż pacjent ją otworzy. Otwiera okienko: po co ta
 * faza, cele, kiedy przejdziesz dalej i zasady — to samo, co terapeuta wpisał
 * przy tworzeniu protokołu, w jednym miejscu.
 */
export function PhaseHelp({ phase }: { phase: NonNullable<PhaseInfo> }) {
  const [open, setOpen] = useState(false)
  const [dismissed, setDismissed] = useState(false)
  // Na serwerze „widziane”, żeby podpowiedź nie mignęła przy hydracji.
  const seen = useSyncExternalStore(onStorage, readSeen, () => true)
  const fresh = !seen && !dismissed
  const { rules, criteria } = phaseCriteria(phase)
  const why = phase.description || phase.patient_intro
  const intro = phase.description && phase.patient_intro && phase.patient_intro !== phase.description ? phase.patient_intro : null

  const openHelp = () => {
    setOpen(true)
    setDismissed(true)
    try { localStorage.setItem(SEEN_KEY, "1") } catch { /* ignore */ }
  }
  const weeks = phase.duration_weeks

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false) }
    window.addEventListener("keydown", onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      window.removeEventListener("keydown", onKey)
      document.body.style.overflow = prev
    }
  }, [open])

  if (!why && !phase.goals && !rules && criteria.length === 0) return null

  return (
    <>
      <button
        type="button"
        onClick={openHelp}
        className="relative inline-flex items-center gap-1.5 rounded-full bg-[#2d6ae0]/15 py-[7px] pl-2.5 pr-3.5 text-[13.5px] font-medium text-[#8fb2ff] hover:bg-[#2d6ae0]/25 active:scale-[0.97] transition"
      >
        {fresh ? <span className="pl-ring-loop pointer-events-none absolute inset-0 rounded-full border-2 border-[#2d6ae0]" aria-hidden /> : null}
        <HelpCircle size={16} strokeWidth={2.2} />
        Po co ta faza?
        {fresh ? <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-[#2d6ae0] ring-2 ring-[#0d0f1a]" aria-label="nowe" /> : null}
      </button>

      {open && (
        <div className="fixed inset-0 z-[70] flex flex-col justify-end lg:justify-center" role="dialog" aria-modal="true" aria-label="Po co ta faza">
          <button type="button" aria-label="Zamknij" onClick={() => setOpen(false)} className="absolute inset-0 bg-black/70 animate-in fade-in duration-200 cursor-default" />
          <div
            className="relative w-full max-w-lg mx-auto max-h-[88vh] overflow-y-auto overscroll-contain rounded-t-[26px] lg:rounded-[26px] bg-[#171a2b] text-white animate-in slide-in-from-bottom duration-300"
            style={{ paddingBottom: "max(24px, env(safe-area-inset-bottom))" }}
          >
            <div className="sticky top-0 z-10 flex items-start gap-3 bg-[#171a2b] px-5 pt-5 pb-3">
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#2d6ae0]">Po co ta faza?</p>
                <h3 className="mt-1.5 text-[20px] font-semibold leading-tight tracking-[-0.02em]">{phase.name}</h3>
                <p className="mt-1 text-[13px] text-[#8a8a8a]">
                  {[phase.protocolName, weeks ? `${weeks} ${plural(weeks, "tydzień", "tygodnie", "tygodni")}` : null].filter(Boolean).join(" · ")}
                </p>
              </div>
              <button type="button" onClick={() => setOpen(false)} aria-label="Zamknij" className="w-8 h-8 rounded-full bg-white/[0.08] flex items-center justify-center shrink-0 active:opacity-70">
                <X size={16} />
              </button>
            </div>

            <div className="px-5 space-y-5 pt-1">
              {why ? <Block icon={BookOpen} title="O co chodzi w tej fazie"><Prose>{why}</Prose></Block> : null}
              {intro ? <Block icon={Compass} title="Co Cię czeka"><Prose>{intro}</Prose></Block> : null}
              {phase.goals ? <Block icon={Target} title="Cele"><Prose>{phase.goals}</Prose></Block> : null}
              {criteria.length > 0 ? (
                <Block icon={Flag} title="Kiedy przejdziesz dalej" color="#4ADE80">
                  <ul className="space-y-1.5">
                    {criteria.map((c, i) => (
                      <li key={i} className="flex gap-2 text-[14.5px] leading-[1.45] text-white/85">
                        <span className="mt-[7px] w-1.5 h-1.5 rounded-full bg-[#4ADE80] shrink-0" />
                        {c.text}
                      </li>
                    ))}
                  </ul>
                  <p className="mt-2.5 text-[12.5px] leading-[1.45] text-[#8a8a8a]">
                    O przejściu do kolejnej fazy decyduje Twój fizjoterapeuta — po rozmowie lub ocenie na wizycie.
                  </p>
                </Block>
              ) : null}
              {rules ? <Block icon={ShieldCheck} title="Zasady" color="#2d6ae0"><Prose>{rules}</Prose></Block> : null}
            </div>
          </div>
        </div>
      )}
    </>
  )
}

function Block({ icon: Icon, title, color = "#fff", children }: { icon: typeof Target; title: string; color?: string; children: React.ReactNode }) {
  return (
    <section>
      <div className="flex items-center gap-2">
        <Icon size={16} style={{ color }} />
        <h4 className="text-[15px] font-semibold">{title}</h4>
      </div>
      <div className="mt-2">{children}</div>
    </section>
  )
}
