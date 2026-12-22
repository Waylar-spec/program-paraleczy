"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { ChevronLeft, ChevronRight, Flag } from "lucide-react"
import { toast } from "sonner"
import { movePatientProtocolPhase } from "@/lib/actions/protocol-progress"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"

type Props = {
  patientProtocolId: string
  isCompleted: boolean
  currentPhaseName: string | null
  previousPhaseName: string | null
  nextPhaseName: string | null
  /** Gotowość z danych — pokazujemy ją w potwierdzeniu, ale nie blokujemy decyzji klinicysty. */
  readinessLabel: string
  ready: boolean
}

type Direction = "next" | "previous"

export function PhaseMoveButtons({
  patientProtocolId,
  isCompleted,
  currentPhaseName,
  previousPhaseName,
  nextPhaseName,
  readinessLabel,
  ready,
}: Props) {
  const router = useRouter()
  const [pending, setPending] = useState<Direction | null>(null)
  const [loading, setLoading] = useState(false)

  const isLast = !isCompleted && !nextPhaseName
  const canPrev = isCompleted || !!previousPhaseName
  const canNext = !isCompleted

  async function confirm() {
    if (!pending) return
    setLoading(true)
    try {
      await movePatientProtocolPhase(patientProtocolId, pending)
      toast.success(
        pending === "next"
          ? isLast ? "Protokół zakończony" : `Faza: ${nextPhaseName}`
          : `Cofnięto do fazy: ${isCompleted ? currentPhaseName ?? "ostatniej" : previousPhaseName}`,
        { description: !(pending === "next" && isLast) ? "Program ćwiczeń tej fazy został przypisany pacjentowi" : undefined },
      )
      setPending(null)
      router.refresh()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Nie udało się zmienić fazy")
    } finally {
      setLoading(false)
    }
  }

  const targetName =
    pending === "next" ? (isLast ? null : nextPhaseName) : isCompleted ? currentPhaseName : previousPhaseName

  return (
    <>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setPending("previous")}
          disabled={!canPrev || loading}
          className="inline-flex items-center gap-1 h-9 px-3 rounded-full border border-gray-300 bg-white text-sm text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:hover:bg-transparent transition-colors"
        >
          <ChevronLeft size={15} />
          Poprzednia faza
        </button>
        <button
          type="button"
          onClick={() => setPending("next")}
          disabled={!canNext || loading}
          className={`inline-flex items-center gap-1 h-9 px-3.5 rounded-full text-sm font-medium transition-colors disabled:opacity-40 ${
            ready ? "bg-navy-500 hover:bg-navy-600 text-white" : "border border-navy-200 text-navy-600 hover:bg-navy-50"
          }`}
        >
          {isLast ? <Flag size={14} /> : null}
          {isLast ? "Zakończ protokół" : "Następna faza"}
          {!isLast && <ChevronRight size={15} />}
        </button>
      </div>

      <Dialog open={pending !== null} onOpenChange={(o) => { if (!o && !loading) setPending(null) }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {pending === "next" ? (isLast ? "Zakończyć protokół?" : "Przejść do następnej fazy?") : "Cofnąć do poprzedniej fazy?"}
            </DialogTitle>
            <DialogDescription>
              {pending === "next" && isLast
                ? `Pacjent kończy ostatnią fazę „${currentPhaseName ?? ""}”. Protokół zostanie oznaczony jako zakończony.`
                : `${currentPhaseName && !isCompleted ? `„${currentPhaseName}” → ` : ""}„${targetName ?? ""}”. Pacjent dostanie program ćwiczeń tej fazy od dziś.`}
            </DialogDescription>
          </DialogHeader>

          {pending === "next" && (
            <p className={`text-xs rounded-lg px-3 py-2 ${ready ? "bg-green-50 text-green-700" : "bg-amber-50 text-amber-700"}`}>
              {ready
                ? `Dane pacjenta: ${readinessLabel.toLowerCase()}. Potwierdź kryteria kliniczne fazy.`
                : `Dane pacjenta nie potwierdzają jeszcze gotowości (${readinessLabel.toLowerCase()}). Sprawdź listę kryteriów przed decyzją.`}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setPending(null)}
              disabled={loading}
              className="h-9 px-3 rounded-full border border-gray-300 bg-white text-sm text-gray-600 hover:bg-gray-50"
            >
              Anuluj
            </button>
            <button
              type="button"
              onClick={confirm}
              disabled={loading}
              className="h-9 px-4 rounded-full bg-navy-500 hover:bg-navy-600 text-white text-sm font-medium disabled:opacity-50"
            >
              {loading ? "Zapisywanie…" : pending === "next" ? (isLast ? "Zakończ" : "Przejdź dalej") : "Cofnij fazę"}
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
