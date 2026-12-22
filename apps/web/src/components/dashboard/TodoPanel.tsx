"use client"

import Link from "next/link"
import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { ArrowRight, CalendarClock, CheckCheck, Archive, Loader2, AlertTriangle, MessageCircle, Undo2, Check } from "lucide-react"
import { toast } from "sonner"
import { advancePhases, completeProtocols, extendProgram, finishProgram, setEasierRequestDone } from "@/lib/actions/dashboard-tasks"
import { movePatientProtocolPhase } from "@/lib/actions/protocol-progress"

export type TodoPhase = {
  patientProtocolId: string
  patientId: string
  patientName: string
  protocolName: string
  phaseName: string
  nextPhaseName: string | null
  phaseIndex: number
  totalPhases: number
  day: number
  plannedDays: number
  reason: "ready" | "time"
  adherence7: number | null
  painAvg7: number | null
}
export type TodoStale = { patientProtocolId: string; patientId: string; patientName: string; protocolName: string }
export type TodoEasier = {
  messageId: string
  patientProtocolId: string
  patientId: string
  patientName: string
  protocolName: string
  phaseName: string
  prevPhaseName: string | null
  reason: string
  pain: number | null
  comment: string | null
  createdAt: string
}
export type TodoExpired = { programId: string; patientId: string; patientName: string; name: string; endDate: string }

const fmt = (d: string) => new Date(d).toLocaleDateString("pl-PL", { day: "numeric", month: "short" })

export function TodoPanel({ phases, stale, expired, easier = [] }: { phases: TodoPhase[]; stale: TodoStale[]; expired: TodoExpired[]; easier?: TodoEasier[] }) {
  const [confirmBack, setConfirmBack] = useState<string | null>(null)
  const router = useRouter()
  const [pending, start] = useTransition()
  const [busy, setBusy] = useState<string | null>(null)
  const [showStale, setShowStale] = useState(false)

  function run(key: string, fn: () => Promise<unknown>, done: string) {
    setBusy(key)
    start(async () => {
      try {
        await fn()
        toast.success(done)
        router.refresh()
      } catch {
        toast.error("Nie udało się — spróbuj ponownie")
      } finally {
        setBusy(null)
      }
    })
  }

  function markDone(messageId: string) {
    const key = `d-${messageId}`
    setBusy(key)
    start(async () => {
      try {
        await setEasierRequestDone(messageId, true)
        toast.success("Prośba odhaczona", {
          action: { label: "Cofnij", onClick: () => run(key, () => setEasierRequestDone(messageId, false), "Prośba wróciła na listę") },
        })
        router.refresh()
      } catch {
        toast.error("Nie udało się — spróbuj ponownie")
      } finally {
        setBusy(null)
      }
    })
  }

  const total = easier.length + phases.length + expired.length + (stale.length ? 1 : 0)
  if (total === 0) {
    return (
      <div className="bg-white rounded-[20px] p-5 text-sm text-gray-500">
        <h2 className="text-[19px] font-semibold text-gray-900 mb-1">Do zrobienia</h2>
        Nic nie czeka na Twoją decyzję.
      </div>
    )
  }

  return (
    <div className="bg-white rounded-[20px] overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 border-b border-gray-100">
        <h2 className="text-[19px] font-semibold text-gray-900">
          Do zrobienia <span className="ml-1 text-sm font-normal text-gray-400">({total})</span>
        </h2>
        {phases.length > 1 && (
          <button
            type="button"
            disabled={pending}
            onClick={() => {
              if (!confirm(`Przenieść ${phases.length} pacjentów na kolejną fazę? Każdy dostanie program nowej fazy, a program obecnej fazy się zakończy.`)) return
              run("all", () => advancePhases(phases.map((p) => ({ patientProtocolId: p.patientProtocolId, patientId: p.patientId }))), "Fazy zatwierdzone")
            }}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-navy-500 hover:bg-navy-600 text-white text-sm font-medium disabled:opacity-50"
          >
            {busy === "all" ? <Loader2 size={14} className="animate-spin" /> : <CheckCheck size={14} />}
            Zatwierdź wszystkie ({phases.length})
          </button>
        )}
      </div>

      <ul className="divide-y divide-gray-100">
        {easier.map((e) => (
          <li key={`e-${e.patientProtocolId}`} className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 px-5 py-3.5 bg-amber-50/60">
            <div className="flex-1 min-w-0">
              <Link href={`/pacjenci/${e.patientId}`} prefetch={false} className="text-[16px] font-medium text-gray-900 hover:text-navy-600">
                {e.patientName}
              </Link>
              <p className="text-sm text-amber-800 mt-0.5">
                <AlertTriangle size={11} className="inline -mt-0.5" /> Prosi o łatwiejszy etap: {e.reason.charAt(0).toLowerCase() + e.reason.slice(1)}
                {e.pain !== null && <span className={e.pain >= 7 ? "font-semibold text-red-700" : ""}>, ból {e.pain}/10</span>}
              </p>
              <p className="text-sm text-gray-600 mt-0.5">
                {e.protocolName}, {e.phaseName}
                {e.comment && <span className="">, „{e.comment}”</span>}
              </p>
            </div>
            <div className="flex flex-wrap gap-2 shrink-0">
              <button
                type="button"
                disabled={pending}
                onClick={() => markDone(e.messageId)}
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full border border-gray-300 bg-white text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50"
              >
                {busy === `d-${e.messageId}` ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
                Załatwione
              </button>
              {e.prevPhaseName && (
                <button
                  type="button"
                  disabled={pending}
                  title={`Cofnij do: ${e.prevPhaseName}`}
                  onClick={() => {
                    if (confirmBack !== e.patientProtocolId) {
                      setConfirmBack(e.patientProtocolId)
                      setTimeout(() => setConfirmBack((c) => (c === e.patientProtocolId ? null : c)), 3000)
                      return
                    }
                    setConfirmBack(null)
                    run(`e-${e.patientProtocolId}`, () => movePatientProtocolPhase(e.patientProtocolId, "previous"), "Cofnięto do poprzedniej fazy")
                  }}
                  className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-full text-sm font-medium disabled:opacity-50 ${
                    confirmBack === e.patientProtocolId ? "bg-amber-600 text-white" : "border border-amber-300 text-amber-800 hover:bg-amber-100"
                  }`}
                >
                  {busy === `e-${e.patientProtocolId}` ? <Loader2 size={14} className="animate-spin" /> : <Undo2 size={14} />}
                  {confirmBack === e.patientProtocolId ? "Potwierdź" : "Cofnij fazę"}
                </button>
              )}
              <Link href={`/komunikacja/${e.patientId}`} prefetch={false} className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full border border-gray-300 bg-white text-sm text-gray-700 hover:bg-gray-50">
                <MessageCircle size={14} />
                Odpisz
              </Link>
            </div>
          </li>
        ))}

        {phases.map((p) => (
          <li key={p.patientProtocolId} className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 px-5 py-3.5">
            <div className="flex-1 min-w-0">
              <Link href={`/pacjenci/${p.patientId}/protokol/${p.patientProtocolId}`} prefetch={false} className="text-[16px] font-medium text-gray-900 hover:text-navy-600">
                {p.patientName}
              </Link>
              <p className="text-sm text-gray-600 mt-0.5">
                {p.reason === "ready" ? "Spełnia kryteria przejścia" : `Faza minęła (dzień ${p.day}/${p.plannedDays})`}
                {", "}
                {p.protocolName}
              </p>
              <p className="text-sm text-gray-800 mt-0.5">
                {p.phaseName} <ArrowRight size={11} className="inline -mt-0.5 text-gray-400" />{" "}
                <span className="font-medium">{p.nextPhaseName ?? "zakończenie protokołu"}</span>
                {p.adherence7 !== null && <span className="text-gray-400">, wykonanie 7 dni {p.adherence7}%</span>}
                {p.painAvg7 !== null && <span className="text-gray-400">, ból {p.painAvg7.toFixed(1).replace(".", ",")}/10</span>}
              </p>
            </div>
            <button
              type="button"
              disabled={pending}
              onClick={() => run(p.patientProtocolId, () => advancePhases([{ patientProtocolId: p.patientProtocolId, patientId: p.patientId }]), p.nextPhaseName ? "Przeniesiono na kolejną fazę" : "Protokół zakończony")}
              className="shrink-0 inline-flex items-center justify-center gap-1.5 h-8 px-3 rounded-full border border-navy-200 text-navy-700 hover:bg-navy-50 text-sm font-medium disabled:opacity-50"
            >
              {busy === p.patientProtocolId ? <Loader2 size={14} className="animate-spin" /> : <ArrowRight size={14} />}
              {p.nextPhaseName ? "Przejdź na kolejną" : "Zakończ protokół"}
            </button>
          </li>
        ))}

        {expired.map((e) => (
          <li key={e.programId} className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 px-5 py-3.5">
            <div className="flex-1 min-w-0">
              <Link href={`/pacjenci/${e.patientId}`} prefetch={false} className="text-[16px] font-medium text-gray-900 hover:text-navy-600">
                {e.patientName}
              </Link>
              <p className="text-sm text-gray-600 mt-0.5">
                <CalendarClock size={11} className="inline -mt-0.5" /> Program „{e.name}” skończył się {fmt(e.endDate)}, a pacjent dalej ćwiczy
              </p>
            </div>
            <div className="flex gap-2 shrink-0">
              <button type="button" disabled={pending} onClick={() => run(e.programId + "x", () => extendProgram(e.programId, 4), "Przedłużono o 4 tygodnie")} className="h-8 px-3 rounded-full border border-gray-300 bg-white text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50">
                {busy === e.programId + "x" ? <Loader2 size={14} className="animate-spin" /> : "Przedłuż 4 tyg."}
              </button>
              <button type="button" disabled={pending} onClick={() => run(e.programId + "f", () => finishProgram(e.programId), "Program zakończony")} className="h-8 px-3 rounded-full border border-gray-300 bg-white text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50">
                {busy === e.programId + "f" ? <Loader2 size={14} className="animate-spin" /> : "Zakończ"}
              </button>
            </div>
          </li>
        ))}

        {stale.length > 0 && (
          <li className="px-5 py-3.5">
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900">{stale.length} protokołów bez ćwiczeń od 30 dni</p>
                <button type="button" onClick={() => setShowStale((v) => !v)} className="text-xs text-navy-600 hover:underline mt-0.5">
                  {showStale ? "Ukryj listę" : "Pokaż listę"}
                </button>
              </div>
              <button
                type="button"
                disabled={pending}
                onClick={() => {
                  if (!confirm(`Zakończyć ${stale.length} protokołów bez aktywności? Programy z ich faz też się zakończą.`)) return
                  run("stale", () => completeProtocols(stale.map((s) => ({ patientProtocolId: s.patientProtocolId, patientId: s.patientId }))), "Protokoły zakończone")
                }}
                className="shrink-0 inline-flex items-center justify-center gap-1.5 h-8 px-3 rounded-full border border-gray-300 bg-white text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50"
              >
                {busy === "stale" ? <Loader2 size={14} className="animate-spin" /> : <Archive size={14} />}
                Zakończ wszystkie
              </button>
            </div>
            {showStale && (
              <ul className="mt-2 space-y-1">
                {stale.map((s) => (
                  <li key={s.patientProtocolId} className="text-xs text-gray-600">
                    <Link href={`/pacjenci/${s.patientId}`} prefetch={false} className="hover:text-navy-600">{s.patientName}</Link>
                    <span className="text-gray-400">, {s.protocolName}</span>
                  </li>
                ))}
              </ul>
            )}
          </li>
        )}
      </ul>
    </div>
  )
}
