"use client"

import { useEffect, useRef, useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { AlertTriangle, ChevronDown, Clock, Loader2 } from "lucide-react"
import { requestEasierPhase } from "@/lib/actions/patient-phase-request"

// Pacjent: „Za ciężko albo boli?” → prośba o łatwiejszy etap do fizjoterapeuty.
// Jasna karta — czytelna też na ciemnym ekranie końca treningu. Faza nie zmienia się sama — decyduje fizjoterapeuta.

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
  className?: string
}

export function EasierPhaseRequest({ kod, patientProtocolId, firstPhase, pendingSince, defaultOpen = false, className = "" }: Props) {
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
      <div className={`${className} rounded-[20px] bg-amber-50 px-5 py-4 flex gap-2.5 text-left`}>
        <Clock size={16} className="text-amber-800 shrink-0 mt-0.5" />
        <div>
          <p className="text-[16px] font-semibold text-amber-800">Prośba wysłana do fizjoterapeuty</p>
          <p className="text-[15px] text-gray-700 mt-0.5 leading-relaxed">
            Odpowie w czacie albo zmieni Ci etap. Do tego czasu ćwicz tylko w zakresie bez bólu i pomiń ćwiczenia, które bolą.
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
        setError("Nie udało się wysłać. Spróbuj ponownie albo napisz w czacie")
      }
    })
  }

  return (
    <div ref={boxRef} className={`${className} rounded-[20px] bg-gray-50 text-left`}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between gap-3 px-5 py-4 text-left"
        aria-expanded={open}
      >
        <span>
          <span className="block text-[16px] font-semibold text-gray-900">Za ciężko albo boli?</span>
          <span className="block text-[15px] text-gray-500 mt-0.5">
            {firstPhase ? "Poproś o łatwiejszą wersję ćwiczeń" : "Poproś o powrót do łatwiejszego etapu"}
          </span>
        </span>
        <ChevronDown size={16} className={`text-gray-500 shrink-0 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div className="px-5 pb-5 space-y-5">
          <div>
            <p className="text-[15px] font-semibold text-gray-900 mb-2">Co się dzieje?</p>
            <div className="flex flex-wrap gap-2">
              {REASONS.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setReason(r)}
                  className={`px-3 py-2 rounded-full text-[15px] font-medium transition-colors ${
                    reason === r ? "bg-navy-500 text-white" : "bg-white text-gray-900 hover:bg-gray-100"
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <p className="text-[15px] font-semibold text-gray-900">Ból teraz</p>
              <span className={`text-[16px] font-semibold ${pain >= 7 ? "text-red-600" : pain >= 4 ? "text-amber-800" : "text-emerald-700"}`}>{pain}/10</span>
            </div>
            <input
              type="range"
              min={0}
              max={10}
              step={1}
              value={pain}
              onChange={(e) => setPain(Number(e.target.value))}
              className="w-full accent-navy-500"
              aria-label="Ból od 0 do 10"
            />
            <div className="flex justify-between text-[14px] text-gray-500 mt-0.5">
              <span>brak</span>
              <span>najgorszy</span>
            </div>
          </div>

          {pain >= 7 && (
            <div className="rounded-[12px] bg-red-50 border border-red-200 px-3 py-2.5 flex gap-2">
              <AlertTriangle size={15} className="text-red-600 shrink-0 mt-0.5" />
              <p className="text-[15px] text-gray-700 leading-relaxed">
                Przerwij ćwiczenia do kontaktu z fizjoterapeutą. Jeśli ból jest bardzo silny lub narasta, albo pojawia się gorączka,
                drętwienie czy osłabienie nogi lub ręki, skontaktuj się z lekarzem.
              </p>
            </div>
          )}

          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            maxLength={1000}
            rows={3}
            placeholder="Opcjonalnie: przy którym ćwiczeniu, od kiedy…"
            className="w-full rounded-[14px] bg-white border border-gray-300 px-3 py-2 text-[16px] text-gray-900 placeholder:text-gray-500 focus:outline-none focus:border-navy-500"
          />

          {error && <p className="text-[15px] text-red-600">{error}</p>}

          <button
            type="button"
            onClick={submit}
            disabled={pending}
            className="w-full h-12 rounded-full bg-navy-500 hover:bg-navy-600 text-white text-[16px] font-semibold disabled:opacity-60 inline-flex items-center justify-center gap-2"
          >
            {pending && <Loader2 size={15} className="animate-spin" />}
            Wyślij prośbę do fizjoterapeuty
          </button>
          <p className="text-[14px] text-gray-500 text-center">O zmianie etapu decyduje Twój fizjoterapeuta.</p>
        </div>
      )}
    </div>
  )
}
