"use client"

import { useRef, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ChevronRight, Clock, CheckCircle2, Circle, MoreVertical, Trash2, Pencil, Check, X, AlertTriangle, MessageCircle, Undo2 } from "lucide-react"
import { advancePhase, setPatientPhase, removePatientProtocol, updatePatientProtocol } from "@/lib/actions/protocols"
import { setEasierRequestDone } from "@/lib/actions/dashboard-tasks"
import type { ProtocolProgressSummary, ReadinessLevel } from "@/lib/analytics/protocol-progress"
import { toast } from "sonner"

const READINESS_BADGE: Record<ReadinessLevel, string> = {
  ready: "bg-green-50 text-green-700",
  almost: "bg-amber-50 text-amber-700",
  not_ready: "bg-gray-100 text-gray-500",
  not_started: "bg-gray-100 text-gray-500",
  completed: "bg-gray-100 text-gray-500",
}

type PatientProtocol = {
  id: string
  status: string
  start_date: string
  custom_name?: string | null
  rehabilitation_protocols: {
    id: string
    name: string
    body_part: string | null
    total_weeks: number | null
    protocol_phases: { id: string; order: number; name: string; duration_weeks: number }[]
  } | null
  current_phase: { id: string; order: number; name: string; duration_weeks: number } | null
  progress?: ProtocolProgressSummary | null
}

type EasierRequest = { messageId: string; reason: string; pain: number | null; comment: string | null; createdAt: string }

interface Props {
  patientProtocol: PatientProtocol
  patientId: string
  easierRequest?: EasierRequest | null
}

export function PatientProtocolCard({ patientProtocol: pp, patientId, easierRequest }: Props) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [confirmAdvance, setConfirmAdvance] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  // Oś faz: pierwsze kliknięcie tylko zaznacza fazę, drugie ją zmienia (chroni przed przypadkowym kliknięciem)
  const [confirmPhaseId, setConfirmPhaseId] = useState<string | null>(null)
  const menuRef = useRef<HTMLDivElement>(null)

  // ── Custom name editing ───────────────────────────────────────────────────
  const [editingName, setEditingName] = useState(false)
  const [nameValue, setNameValue] = useState(pp.custom_name ?? pp.rehabilitation_protocols?.name ?? "")
  const [displayCustomName, setDisplayCustomName] = useState(pp.custom_name ?? null)
  const [savingName, setSavingName] = useState(false)

  const protocol = pp.rehabilitation_protocols
  if (!protocol) return null

  const phases = [...(protocol.protocol_phases ?? [])].sort((a, b) => a.order - b.order)
  const currentPhase = pp.current_phase
  const currentPhaseIndex = currentPhase ? phases.findIndex((p) => p.id === currentPhase.id) : -1
  const isCompleted = pp.status === "completed"
  const isLastPhase = phases.length === 0 || currentPhaseIndex === phases.length - 1

  async function handleAdvance() {
    if (!confirmAdvance) {
      setConfirmAdvance(true)
      setTimeout(() => setConfirmAdvance(false), 3000)
      return
    }
    setConfirmAdvance(false)
    setLoading(true)
    try {
      await advancePhase(pp.id, patientId)
      if (isLastPhase) {
        toast.success("Protokół zakończony")
      } else {
        toast.success(`Faza: ${phases[currentPhaseIndex + 1]?.name}`, {
          description: "Program ćwiczeń został automatycznie przypisany",
        })
      }
      router.refresh()
    } catch {
      toast.error("Błąd zmiany fazy")
    } finally {
      setLoading(false)
    }
  }

  function handleTimelineClick(phaseId: string, phaseName: string) {
    if (confirmPhaseId !== phaseId) {
      setConfirmPhaseId(phaseId)
      setTimeout(() => setConfirmPhaseId((cur) => (cur === phaseId ? null : cur)), 3000)
      return
    }
    setConfirmPhaseId(null)
    handleSetPhase(phaseId, phaseName)
  }

  async function handleSetPhase(phaseId: string, phaseName: string) {
    if (loading) return
    setLoading(true)
    setMenuOpen(false)
    try {
      await setPatientPhase(pp.id, patientId, phaseId)
      toast.success(`Zmieniono na: ${phaseName}`)
      router.refresh()
    } catch {
      toast.error("Błąd zmiany fazy")
    } finally {
      setLoading(false)
    }
  }

  async function handleEasierDone() {
    if (!easierRequest) return
    setLoading(true)
    try {
      await setEasierRequestDone(easierRequest.messageId, true)
      toast.success("Prośba odhaczona")
      router.refresh()
    } catch {
      toast.error("Nie udało się odhaczyć prośby")
    } finally {
      setLoading(false)
    }
  }

  async function handleSaveName() {
    setSavingName(true)
    try {
      await updatePatientProtocol(pp.id, patientId, { customName: nameValue.trim() || null })
      setDisplayCustomName(nameValue.trim() || null)
      setEditingName(false)
      toast.success("Nazwa zaktualizowana")
    } catch {
      toast.error("Nie udało się zmienić nazwy")
    } finally {
      setSavingName(false)
    }
  }

  async function handleDelete() {
    if (!confirmDelete) {
      setConfirmDelete(true)
      setMenuOpen(false)
      setTimeout(() => setConfirmDelete(false), 4000)
      return
    }
    setConfirmDelete(false)
    setLoading(true)
    try {
      await removePatientProtocol(pp.id, patientId)
      toast.success("Protokół usunięty")
      router.refresh()
    } catch {
      toast.error("Błąd usuwania protokołu")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="rounded-[20px] border border-gray-200">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-5 pt-4">
        <div className="min-w-0 basis-full sm:flex-1 sm:basis-0">
          {editingName ? (
            <div className="flex items-center gap-1.5">
              <input
                autoFocus
                value={nameValue}
                onChange={(e) => setNameValue(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") handleSaveName(); if (e.key === "Escape") setEditingName(false) }}
                placeholder={protocol.name}
                className="flex-1 h-6 px-1.5 text-sm font-semibold border border-navy-300 rounded focus:outline-none focus:ring-2 focus:ring-navy-300 min-w-0"
              />
              <button onClick={handleSaveName} disabled={savingName} className="w-5 h-5 flex items-center justify-center rounded bg-navy-500 text-white disabled:opacity-50">
                <Check size={10} />
              </button>
              <button onClick={() => setEditingName(false)} className="w-5 h-5 flex items-center justify-center rounded border border-gray-200 text-gray-500 hover:bg-gray-50">
                <X size={10} />
              </button>
            </div>
          ) : (
            <p className="text-[17px] font-semibold text-gray-900">{displayCustomName || protocol.name}</p>
          )}
          <div className="flex items-center gap-2 mt-0.5">
            {protocol.body_part && (
              <span className="text-xs text-gray-500">{protocol.body_part}</span>
            )}
            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
              isCompleted
                ? "bg-gray-100 text-gray-500"
                : "bg-navy-50 text-navy-600"
            }`}>
              {isCompleted ? "Zakończony" : "Aktywny"}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {/* Advance / complete button */}
          {!isCompleted && (
            <button
              onClick={handleAdvance}
              disabled={loading}
              className={`inline-flex items-center gap-1 h-8 px-3.5 rounded-full text-sm font-medium transition-colors disabled:opacity-50 ${
                confirmAdvance
                  ? "bg-navy-500 text-white"
                  : "border border-gray-300 text-gray-600 hover:bg-gray-50 hover:border-navy-200 hover:text-navy-600"
              }`}
            >
              {loading ? "..." : confirmAdvance ? "Potwierdź" : isLastPhase ? "Zakończ" : "Następna faza"}
              {!loading && !confirmAdvance && !isLastPhase && <ChevronRight size={12} />}
            </button>
          )}

          {/* Delete confirm pill */}
          {confirmDelete && (
            <button
              onClick={handleDelete}
              disabled={loading}
              className="inline-flex items-center gap-1 h-7 px-2.5 rounded-lg text-xs font-medium bg-red-500 text-white transition-colors"
            >
              <Trash2 size={11} />
              Usuń?
            </button>
          )}

          {/* Menu */}
          <div className="relative" ref={menuRef}>
            <button
              onClick={() => setMenuOpen((o) => !o)}
              className="w-8 h-8 flex items-center justify-center rounded-full border border-gray-300 bg-white hover:bg-white hover:border-gray-300 transition-colors text-gray-400 hover:text-gray-600"
            >
              <MoreVertical size={14} />
            </button>

            {menuOpen && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} />
                <div className="absolute right-0 top-8 z-20 bg-white rounded-xl shadow-lg border border-gray-100 py-1 min-w-[180px]">
                  {/* Phase list */}
                  {phases.length > 0 && (
                    <>
                      <p className="px-3 pt-1.5 pb-1 text-xs font-semibold text-gray-400">
                        Zmień fazę
                      </p>
                      {phases.map((phase, i) => {
                        const isCurrent = phase.id === currentPhase?.id && !isCompleted
                        return (
                          <button
                            key={phase.id}
                            onClick={() => handleSetPhase(phase.id, phase.name)}
                            disabled={isCurrent}
                            className={`w-full text-left flex items-center gap-2 px-3 py-1.5 text-xs transition-colors ${
                              isCurrent
                                ? "text-navy-600 font-medium bg-navy-50/50 cursor-default"
                                : "text-gray-700 hover:bg-gray-50"
                            }`}
                          >
                            <span className="w-4 h-4 rounded-full border border-gray-200 flex items-center justify-center text-xs font-bold text-gray-500 shrink-0">
                              {i + 1}
                            </span>
                            <span className="truncate">{phase.name}</span>
                            {isCurrent && <span className="ml-auto text-xs text-navy-400">aktywna</span>}
                          </button>
                        )
                      })}
                      <div className="border-t border-gray-100 my-1" />
                    </>
                  )}

                  <button
                    onClick={() => { setMenuOpen(false); setEditingName(true); setNameValue(displayCustomName ?? "") }}
                    className="w-full text-left flex items-center gap-2 px-3 py-1.5 text-xs text-gray-700 hover:bg-gray-50 transition-colors"
                  >
                    <Pencil size={12} />
                    Zmień nazwę
                  </button>
                  <button
                    onClick={handleDelete}
                    className="w-full text-left flex items-center gap-2 px-3 py-1.5 text-xs text-red-600 hover:bg-red-50 transition-colors"
                  >
                    <Trash2 size={12} />
                    Usuń protokół
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Prośba pacjenta o łatwiejszy etap */}
      {easierRequest && !isCompleted && (
        <div className="mx-5 mt-3 rounded-[14px] border border-amber-200 bg-amber-50 px-3 py-2.5">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-amber-800">
            <AlertTriangle size={13} />
            Pacjent prosi o łatwiejszy etap
            <span className="font-normal text-amber-700">
              {new Date(easierRequest.createdAt).toLocaleString("pl-PL", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
            </span>
          </p>
          <p className="text-xs text-amber-900 mt-1">
            {easierRequest.reason}
            {easierRequest.pain !== null && (
              <span className={easierRequest.pain >= 7 ? "font-semibold text-red-700" : ""}>, ból {easierRequest.pain}/10</span>
            )}
          </p>
          {easierRequest.comment && <p className="text-xs text-amber-900/80 mt-0.5 ">„{easierRequest.comment}”</p>}
          <div className="flex flex-wrap gap-2 mt-2">
            {currentPhaseIndex > 0 && (
              <button
                type="button"
                onClick={() => handleTimelineClick(phases[currentPhaseIndex - 1].id, phases[currentPhaseIndex - 1].name)}
                disabled={loading}
                className={`inline-flex items-center gap-1 h-7 px-2.5 rounded-full text-xs font-medium disabled:opacity-50 ${
                  confirmPhaseId === phases[currentPhaseIndex - 1].id ? "bg-amber-600 text-white" : "bg-white border border-amber-300 text-amber-800 hover:bg-amber-100"
                }`}
              >
                <Undo2 size={12} />
                {confirmPhaseId === phases[currentPhaseIndex - 1].id ? "Potwierdź" : `Cofnij do: ${phases[currentPhaseIndex - 1].name}`}
              </button>
            )}
            <Link
              href={`/komunikacja/${patientId}`}
              prefetch={false}
              className="inline-flex items-center gap-1 h-7 px-2.5 rounded-full bg-white border border-amber-300 text-xs font-medium text-amber-800 hover:bg-amber-100"
            >
              <MessageCircle size={12} />
              {currentPhaseIndex > 0 ? "Zostaw, odpiszę" : "Odpisz i zmniejsz dawki"}
            </Link>
            <button
              type="button"
              onClick={handleEasierDone}
              disabled={loading}
              className="inline-flex items-center gap-1 h-7 px-2.5 rounded-full bg-white border border-amber-300 text-xs font-medium text-amber-800 hover:bg-amber-100 disabled:opacity-50"
            >
              <Check size={12} />
              Załatwione
            </button>
          </div>
        </div>
      )}

      {/* Postęp bieżącej fazy */}
      {pp.progress && !isCompleted && pp.progress.phaseDay !== null && (
        <div className="px-5 pt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-gray-700">
          <span>
            Faza {pp.progress.currentIndex + 1}/{pp.progress.totalPhases}, dzień {pp.progress.phaseDay} z {(pp.progress.phaseWeeks ?? 0) * 7}
            {pp.progress.overdueDays > 0 && <span className="text-amber-600"> (+{pp.progress.overdueDays})</span>}
          </span>
          <span>
            Ćwiczenia 7 dni:{" "}
            <span className={pp.progress.adherence7 === null ? "" : pp.progress.adherence7 >= 70 ? "text-green-700 font-medium" : pp.progress.adherence7 >= 50 ? "text-amber-600 font-medium" : "text-red-600 font-medium"}>
              {pp.progress.adherence7 !== null ? `${pp.progress.adherence7}%` : "—"}
            </span>
          </span>
          <span>Ból: {pp.progress.painAvg7 !== null ? `${pp.progress.painAvg7}/10` : "—"}</span>
          {(pp.progress.readinessLevel === "ready" || pp.progress.readinessLevel === "almost") && (
            <span className={`px-2 py-0.5 rounded-full font-medium ${READINESS_BADGE[pp.progress.readinessLevel]}`}>
              {pp.progress.readinessLabel}
            </span>
          )}
        </div>
      )}

      {/* Phase timeline */}
      {phases.length > 0 && (
        <div className="px-4 py-3 flex items-center gap-1.5 overflow-x-auto">
          {phases.map((phase, i) => {
            const isDone = (currentPhaseIndex > i && !isCompleted) || isCompleted
            const isCurrent = phase.id === currentPhase?.id && !isCompleted
            return (
              <div key={phase.id} className="flex items-center gap-1.5 shrink-0">
                <button
                  onClick={() => handleTimelineClick(phase.id, phase.name)}
                  disabled={loading || isCurrent}
                  className={`flex items-center gap-1.5 px-2 py-1 rounded-md text-xs transition-colors ${
                    confirmPhaseId === phase.id
                      ? "bg-navy-500 text-white font-medium"
                      : isCurrent
                      ? "bg-navy-50 text-navy-700 font-medium cursor-default"
                      : isDone
                      ? "text-gray-400 hover:bg-gray-100 hover:text-gray-600"
                      : "text-gray-400 hover:bg-gray-100 hover:text-gray-600"
                  }`}
                  title={isCurrent ? undefined : `Przejdź do: ${phase.name}`}
                >
                  {isDone ? (
                    <CheckCircle2 size={12} className="text-green-500 shrink-0" />
                  ) : isCurrent ? (
                    <Clock size={12} className="text-navy-500 shrink-0" />
                  ) : (
                    <Circle size={12} className="shrink-0" />
                  )}
                  <span>{confirmPhaseId === phase.id ? `Przejść do: ${phase.name}?` : phase.name}</span>
                  {confirmPhaseId !== phase.id && <span className="text-gray-400 font-normal">({phase.duration_weeks}t)</span>}
                </button>
                {i < phases.length - 1 && (
                  <ChevronRight size={10} className="text-gray-300 shrink-0" />
                )}
              </div>
            )
          })}
        </div>
      )}

      <div className="px-5 pb-4 pt-0.5">
        <Link
          href={`/pacjenci/${patientId}/protokol/${pp.id}`}
          prefetch={false}
          className="inline-flex items-center gap-1 text-sm font-medium text-navy-600 hover:text-navy-700"
        >
          Postęp, kryteria przejścia i notatki
          <ChevronRight size={12} />
        </Link>
      </div>
    </div>
  )
}
