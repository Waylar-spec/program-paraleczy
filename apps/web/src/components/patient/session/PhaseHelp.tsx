"use client"

import { useEffect, useState, useSyncExternalStore } from "react"
import { X } from "lucide-react"
import { phaseCriteria } from "@/lib/analytics/phase-rules"
import { Prose } from "./primitives"
import { plural, type PhaseInfo } from "./model"

const SEEN_KEY = "pl-phase-help-seen"
const onStorage = (cb: () => void) => { window.addEventListener("storage", cb); return () => window.removeEventListener("storage", cb) }
const readSeen = () => { try { return localStorage.getItem(SEEN_KEY) === "1" } catch { return true } }

/**
 * Pigułka „Po co ta faza?” pod nazwą fazy na początku programu (jedyne miejsce z opisem fazy).
 * Przy pierwszym wejściu ma kropkę „nowe”, aż pacjent ją otworzy. Otwiera okienko: po co ta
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
        className="relative inline-flex h-10 items-center rounded-full bg-navy-50 px-4 text-[15px] font-medium text-navy-600 hover:bg-navy-100 active:scale-[0.97] transition"
      >
        Po co ta faza?
        {fresh ? <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-navy-500 ring-2 ring-white" aria-label="nowe" /> : null}
      </button>

      {open && (
        <div className="fixed inset-0 z-[70] flex flex-col justify-end lg:justify-center" role="dialog" aria-modal="true" aria-label="Po co ta faza">
          <button type="button" aria-label="Zamknij" onClick={() => setOpen(false)} className="absolute inset-0 bg-gray-900/50 animate-in fade-in duration-200 cursor-default" />
          <div
            className="relative w-full max-w-lg mx-auto max-h-[88vh] overflow-y-auto overscroll-contain rounded-t-[26px] lg:rounded-[26px] bg-white text-gray-900 animate-in slide-in-from-bottom duration-300"
            style={{ paddingBottom: "max(24px, env(safe-area-inset-bottom))" }}
          >
            <div className="sticky top-0 z-10 flex items-start gap-3 bg-white px-5 pt-5 pb-3">
              <div className="min-w-0 flex-1">
                <h3 className="text-[24px] font-semibold leading-[1.15]">{phase.name}</h3>
                <p className="mt-1.5 text-[15px] text-gray-600">
                  {[phase.protocolName, weeks ? `${weeks} ${plural(weeks, "tydzień", "tygodnie", "tygodni")}` : null].filter(Boolean).join(", ")}
                </p>
              </div>
              <button type="button" onClick={() => setOpen(false)} aria-label="Zamknij" className="w-10 h-10 rounded-full bg-gray-50 hover:bg-gray-100 flex items-center justify-center shrink-0 active:opacity-70">
                <X size={18} />
              </button>
            </div>

            <div className="px-5 space-y-5 pt-1">
              {why ? <Block title="O co chodzi w tej fazie"><Prose>{why}</Prose></Block> : null}
              {intro ? <Block title="Co Cię czeka"><Prose>{intro}</Prose></Block> : null}
              {phase.goals ? <Block title="Cele"><Prose>{phase.goals}</Prose></Block> : null}
              {criteria.length > 0 ? (
                <Block title="Kiedy przejdziesz dalej">
                  <ul className="space-y-1.5">
                    {criteria.map((c, i) => (
                      <li key={i} className="flex gap-2 text-[16px] leading-[25px] text-gray-700">
                        <span className="mt-[10px] w-1.5 h-1.5 rounded-full bg-navy-500 shrink-0" />
                        {c.text}
                      </li>
                    ))}
                  </ul>
                  <p className="mt-3 text-[15px] leading-[22px] text-gray-600">
                    O przejściu do kolejnej fazy decyduje Twój fizjoterapeuta, po rozmowie lub ocenie na wizycie.
                  </p>
                </Block>
              ) : null}
              {rules ? <Block title="Zasady"><Prose>{rules}</Prose></Block> : null}
            </div>
          </div>
        </div>
      )}
    </>
  )
}

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h4 className="text-[17px] font-semibold">{title}</h4>
      <div className="mt-1.5">{children}</div>
    </section>
  )
}
