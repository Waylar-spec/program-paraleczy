"use client"

import { useEffect, useRef, useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { AlertTriangle, ChevronDown, Clock, Loader2 } from "lucide-react"
import { requestEasierPhase } from "@/lib/actions/patient-phase-request"

// Pacjent: „Za ciężko albo boli?” → prośba o łatwiejszy etap do fizjoterapeuty.
// Ciemny styl jak ProtocolJourney. Faza nie zmienia się sama — decyduje fizjoterapeuta.

const REASONS = [
  "Ból w trakcie lub po ćwiczeniach",
  "Obrzęk albo sztywność",
  "Ćwiczenia są za trudne",
  "Zmęczenie / brak sił",
] as const

type Props = {
  kod: string
  patientProtocolId: string
  firstPhase: boolean
  pendingSince: string | null
  defaultOpen?: boolean
  /** Ciemne tło karty (domyślnie jak w karcie protokołu). */
  className?: string
}

export function EasierPhaseRequest({ kod, patientProtocolId, firstPhase, pendingSince, defaultOpen = false, className = "mx-3 mb-3" }: Props) {
  const router = useRouter()
  const [open, setOpen] = useState(defaultOpen)
  const [reason, setReason] = useState<string | null>(null)
  const [pain, setPain] = useState(4)
  const [comment, setComment] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [sent, setSent] = useState<string | null>(pendingSince)
  const [pending, start] = useTransition()
  const boxRef = useRef<HTMLDivElement>(null)

  // Wejście z linku „Za ciężko albo boli?” — przewiń do rozwiniętego formularza
  useEffect(() => {
    if (defaultOpen && !pendingSince) boxRef.current?.scrollIntoView({ behavior: "smooth", block: "center" })
  }, [defaultOpen, pendingSince])

  if (sent) {
    return (
      <div className={`${className} rounded-[14px] bg-amber-400/10 border border-amber-400/20 px-4 py-3 flex gap-2.5 text-left`}>
        <Clock size={16} className="text-amber-300 shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-semibold text-amber-200">Prośba wysłana do fizjoterapeuty</p>
          <p className="text-xs text-white/70 mt-0.5 leading-relaxed">
            Odpowie w czacie albo zmieni Ci etap. Do tego czasu ćwicz tylko w zakresie bez bólu — pomiń ćwiczenia, które bolą.
          </p>
        </div>
      </div>
    )
  }

  function submit() {
    if (!reason) {
      setError("Wybierz powód")
      return
    }
    setError(null)
    start(async () => {
      try {
        await requestEasierPhase(kod, patientProtocolId, { reason, pain, comment })
        setSent(new Date().toISOString())
        router.refresh()
      } catch {
        setError("Nie udało się wysłać — spróbuj ponownie albo napisz w czacie")
      }
    })
  }

  return (
    <div ref={boxRef} className={`${className} rounded-[14px] bg-[#141727] border border-white/[0.04] text-left`}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left"
        aria-expanded={open}
      >
        <span>
          <span className="block text-sm font-semibold text-white">Za ciężko albo boli?</span>
          <span className="block text-xs text-[#888] mt-0.5">
            {firstPhase ? "Poproś o łatwiejszą wersję ćwiczeń" : "Poproś o powrót do łatwiejszego etapu"}
          </span>
        </span>
        <ChevronDown size={16} className={`text-[#888] shrink-0 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div className="px-4 pb-4 space-y-4">
          <div>
            <p className="text-xs font-semibold text-[#888] uppercase tracking-wider mb-2">Co się dzieje?</p>
            <div className="flex flex-wrap gap-2">
              {REASONS.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setReason(r)}
                  className={`px-3 py-2 rounded-full text-xs font-medium transition-colors ${
                    reason === r ? "bg-[#2d6ae0] text-white" : "bg-white/[0.06] text-white/80 hover:bg-white/10"
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs font-semibold text-[#888] uppercase tracking-wider">Ból teraz</p>
              <span className={`text-sm font-semibold ${pain >= 7 ? "text-red-400" : pain >= 4 ? "text-amber-300" : "text-[#4ADE80]"}`}>{pain}/10</span>
            </div>
            <input
              type="range"
              min={0}
              max={10}
              step={1}
              value={pain}
              onChange={(e) => setPain(Number(e.target.value))}
              className="w-full accent-[#2d6ae0]"
              aria-label="Ból od 0 do 10"
            />
            <div className="flex justify-between text-[10px] text-[#666] mt-0.5">
              <span>brak</span>
              <span>najgorszy</span>
            </div>
          </div>

          {pain >= 7 && (
            <div className="rounded-[12px] bg-red-500/10 border border-red-500/20 px-3 py-2.5 flex gap-2">
              <AlertTriangle size={15} className="text-red-400 shrink-0 mt-0.5" />
              <p className="text-xs text-white/80 leading-relaxed">
                Przerwij ćwiczenia do kontaktu z fizjoterapeutą. Jeśli ból jest bardzo silny lub narasta, albo pojawia się gorączka,
                drętwienie czy osłabienie nogi lub ręki — skontaktuj się z lekarzem.
              </p>
            </div>
          )}

          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            maxLength={1000}
            rows={3}
            placeholder="Opcjonalnie: przy którym ćwiczeniu, od kiedy…"
            className="w-full rounded-[12px] bg-white/[0.05] border border-white/[0.06] px-3 py-2 text-sm text-white placeholder:text-[#666] focus:outline-none focus:border-[#2d6ae0]"
          />

          {error && <p className="text-xs text-red-400">{error}</p>}

          <button
            type="button"
            onClick={submit}
            disabled={pending}
            className="w-full h-11 rounded-[14px] bg-[#2d6ae0] hover:bg-[#2558bd] text-white text-sm font-semibold disabled:opacity-60 inline-flex items-center justify-center gap-2"
          >
            {pending && <Loader2 size={15} className="animate-spin" />}
            Wyślij prośbę do fizjoterapeuty
          </button>
          <p className="text-[11px] text-[#888] text-center">O zmianie etapu decyduje Twój fizjoterapeuta.</p>
        </div>
      )}
    </div>
  )
}
