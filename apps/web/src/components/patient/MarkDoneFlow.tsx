"use client"

import { useState } from "react"
import { toast } from "sonner"
import { logSessionDone } from "@/lib/actions/patient-portal"
import { SessionFeedbackForm } from "@/components/feedback/SessionFeedbackForm"
import { exercisesWord } from "./home/format"
import { VasPainModal } from "./VasPainModal"

/** „Już zrobione”: ocena bólu → zapis całego dzisiejszego treningu → krótka ocena sesji.
 * Zamknięcie pierwszego okna niczego nie zapisuje. */
export function MarkDoneFlow({ kod, programId, left, onSaved, onClose }: {
  kod: string
  programId: string
  /** Ile ćwiczeń zostało dziś do odhaczenia. */
  left: number
  onSaved?: () => void
  onClose: (saved: boolean) => void
}) {
  const [saved, setSaved] = useState(false)
  const [busy, setBusy] = useState(false)

  async function save(pain: number | null) {
    if (busy) return
    setBusy(true)
    try {
      await logSessionDone({ kod, programId, pain })
      setSaved(true)
      onSaved?.()
    } catch {
      toast.error("Nie udało się zapisać. Spróbuj ponownie.")
    } finally {
      setBusy(false)
    }
  }

  if (saved) {
    return <SessionFeedbackForm kod={kod} programId={programId} onDone={() => onClose(true)} onSkip={() => onClose(true)} />
  }
  return (
    <VasPainModal
      title="Trening już za Tobą?"
      text={`Odhaczymy ${left === 1 ? "1 ćwiczenie" : `${left} ${exercisesWord(left)}`} na dziś. Zaznacz, jak mocno bolało po treningu: 0 to brak bólu, 10 to najsilniejszy.`}
      skipLabel="Odhacz bez oceny bólu"
      busy={busy}
      onSubmit={save}
      onCancel={() => onClose(false)}
    />
  )
}
