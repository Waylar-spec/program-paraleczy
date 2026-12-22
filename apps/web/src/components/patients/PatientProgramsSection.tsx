"use client"

import { useState } from "react"
import { Printer, Trash2 } from "lucide-react"
import { minutesLabel } from "@/lib/workout-time"
import { toast } from "sonner"
import { PatientProgramEditModal } from "./PatientProgramEditModal"
import { deletePatientProgram, updatePatientProgramFrequency } from "@/lib/actions/patient-programs"

type Program = {
  id: string
  name: string
  status: string
  start_date: string
  end_date: string | null
  sessions_per_week?: number | null
}

interface Props {
  programs: Program[]
  patientId: string
  /** Czas treningu (min) po id programu. */
  minutes?: Record<string, number>
}

export function PatientProgramsSection({ programs, patientId, minutes = {} }: Props) {
  const [editingProgram, setEditingProgram] = useState<Program | null>(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)

  async function handleDelete(programId: string) {
    setDeleting(true)
    try {
      await deletePatientProgram(programId, patientId)
      toast.success("Program usunięty")
      setConfirmDeleteId(null)
    } catch {
      toast.error("Nie udało się usunąć programu")
    } finally {
      setDeleting(false)
    }
  }

  return (
    <>
      {programs.length > 0 ? (
        <div className="divide-y divide-gray-200 border-t border-gray-200">
          {programs.map((program) => (
            <div key={program.id}>
              <div
                className={`flex items-center justify-between -mx-3 rounded-[14px] px-3 py-4 transition-colors ${
                  confirmDeleteId === program.id
                    ? "bg-red-50"
                    : program.status === "active"
                    ? "hover:bg-gray-50"
                    : "opacity-60"
                }`}
              >
                <div
                  className={`flex-1 min-w-0 ${program.status === "active" ? "cursor-pointer" : ""}`}
                  onClick={() => program.status === "active" && confirmDeleteId !== program.id ? setEditingProgram(program) : undefined}
                >
                  <p className="text-[16px] font-medium text-gray-900">{program.name}</p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {program.status === "active" ? "Aktywny" : "Zakończony"}
                    {program.end_date && (
                      <>, kończy się {new Date(program.end_date).toLocaleDateString("pl-PL", { day: "numeric", month: "short" })}</>
                    )}
                    {minutes[program.id] && `, trening ${minutesLabel(minutes[program.id])}`}
                  </p>
                  {program.status === "active" && (
                    <select
                      aria-label="Jak często ćwiczyć"
                      value={String(program.sessions_per_week ?? 7)}
                      onClick={(e) => e.stopPropagation()}
                      onChange={async (e) => {
                        const v = Number(e.target.value)
                        try {
                          await updatePatientProgramFrequency(program.id, patientId, v === 7 ? null : v)
                          toast.success(v === 7 ? "Codziennie" : `${v}× w tygodniu`)
                        } catch {
                          toast.error("Nie udało się zapisać")
                        }
                      }}
                      className="mt-2 h-8 rounded-full border border-gray-300 px-3 text-xs bg-white text-gray-600"
                    >
                      <option value="7">Codziennie</option>
                      {[6, 5, 4, 3, 2, 1].map((n) => (
                        <option key={n} value={String(n)}>{n}× w tygodniu</option>
                      ))}
                    </select>
                  )}
                </div>
                <div className="flex items-center gap-1.5 shrink-0 ml-2">
                  <a
                    href={`/drukuj/program/${program.id}`}
                    target="_blank"
                    onClick={(e) => e.stopPropagation()}
                    className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors"
                    title="Drukuj / PDF"
                  >
                    <Printer size={14} />
                  </a>
                  {confirmDeleteId === program.id ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => setConfirmDeleteId(null)}
                        className="h-7 px-2.5 rounded-full text-xs font-medium text-gray-600 hover:bg-gray-100 transition-colors"
                      >
                        Anuluj
                      </button>
                      <button
                        onClick={() => handleDelete(program.id)}
                        disabled={deleting}
                        className="h-7 px-2.5 rounded-full text-xs font-medium bg-red-500 hover:bg-red-600 text-white disabled:opacity-50 transition-colors"
                      >
                        {deleting ? "Usuwam..." : "Usuń"}
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={(e) => { e.stopPropagation(); setConfirmDeleteId(program.id) }}
                      className="p-1.5 rounded-lg hover:bg-red-50 text-gray-400 hover:text-red-500 transition-colors"
                      title="Usuń program"
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-8 text-gray-400">
          <p className="text-sm">Brak przypisanych programów</p>
        </div>
      )}

      {editingProgram && (
        <PatientProgramEditModal
          programId={editingProgram.id}
          programName={editingProgram.name}
          patientId={patientId}
          onClose={() => setEditingProgram(null)}
        />
      )}
    </>
  )
}
