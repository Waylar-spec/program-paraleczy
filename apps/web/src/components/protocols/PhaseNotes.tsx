"use client"

import { useState } from "react"
import { Pencil, Trash2, Check, X, StickyNote } from "lucide-react"
import { toast } from "sonner"
import {
  addProtocolPhaseNote,
  updateProtocolPhaseNote,
  deleteProtocolPhaseNote,
  type PhaseNote,
} from "@/lib/actions/protocol-progress"

const dateTimeFmt = new Intl.DateTimeFormat("pl-PL", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/Warsaw",
})

function fmtTs(ts: string) {
  return dateTimeFmt.format(new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(ts) ? ts : `${ts}Z`))
}

type Props = {
  patientProtocolId: string
  phaseId: string
  initialNotes: PhaseNote[]
  available: boolean
}

export function PhaseNotes({ patientProtocolId, phaseId, initialNotes, available }: Props) {
  const [notes, setNotes] = useState(initialNotes)
  const [draft, setDraft] = useState("")
  const [saving, setSaving] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editText, setEditText] = useState("")
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)

  if (!available) {
    return (
      <p className="text-xs text-gray-400 italic">
        Notatki do faz będą dostępne po uruchomieniu migracji bazy (patient_protocol_phase_notes).
      </p>
    )
  }

  async function add() {
    if (!draft.trim()) return
    setSaving(true)
    try {
      const note = await addProtocolPhaseNote(patientProtocolId, phaseId, draft)
      setNotes((n) => [note, ...n])
      setDraft("")
    } catch {
      toast.error("Nie udało się zapisać notatki")
    } finally {
      setSaving(false)
    }
  }

  async function saveEdit(id: string) {
    if (!editText.trim()) return
    setSaving(true)
    try {
      const note = await updateProtocolPhaseNote(id, editText)
      setNotes((n) => n.map((x) => (x.id === id ? note : x)))
      setEditingId(null)
    } catch {
      toast.error("Nie udało się zapisać zmian")
    } finally {
      setSaving(false)
    }
  }

  async function remove(id: string) {
    if (confirmDeleteId !== id) {
      setConfirmDeleteId(id)
      setTimeout(() => setConfirmDeleteId((c) => (c === id ? null : c)), 3000)
      return
    }
    setSaving(true)
    try {
      await deleteProtocolPhaseNote(id)
      setNotes((n) => n.filter((x) => x.id !== id))
    } catch {
      toast.error("Nie udało się usunąć notatki")
    } finally {
      setSaving(false)
      setConfirmDeleteId(null)
    }
  }

  return (
    <div className="space-y-2">
      {notes.length === 0 && (
        <p className="text-xs text-gray-400 flex items-center gap-1.5">
          <StickyNote size={12} /> Brak notatek do tej fazy
        </p>
      )}
      {notes.map((note) => (
        <div key={note.id} className="group rounded-lg bg-amber-50/60 border border-amber-100 px-3 py-2">
          {editingId === note.id ? (
            <div className="space-y-1.5">
              <textarea
                autoFocus
                value={editText}
                onChange={(e) => setEditText(e.target.value)}
                rows={3}
                maxLength={5000}
                className="w-full text-sm rounded-[14px] border border-gray-200 px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-navy-300"
              />
              <div className="flex justify-end gap-1">
                <button type="button" onClick={() => setEditingId(null)} className="w-7 h-7 flex items-center justify-center rounded-full border border-gray-300 bg-white text-gray-500 hover:bg-white" aria-label="Anuluj">
                  <X size={13} />
                </button>
                <button type="button" onClick={() => saveEdit(note.id)} disabled={saving} className="w-7 h-7 flex items-center justify-center rounded-full bg-navy-500 text-white disabled:opacity-50" aria-label="Zapisz">
                  <Check size={13} />
                </button>
              </div>
            </div>
          ) : (
            <>
              <p className="text-sm text-gray-800 whitespace-pre-wrap leading-relaxed">{note.content}</p>
              <div className="flex items-center justify-between mt-1">
                <span className="text-xs text-gray-400">
                  {fmtTs(note.created_at)}
                  {note.updated_at && note.updated_at.slice(0, 16) !== note.created_at.slice(0, 16) ? ", edytowano" : ""}
                </span>
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                  <button
                    type="button"
                    onClick={() => { setEditingId(note.id); setEditText(note.content) }}
                    className="w-6 h-6 flex items-center justify-center rounded text-gray-400 hover:text-gray-700 hover:bg-white"
                    aria-label="Edytuj notatkę"
                  >
                    <Pencil size={12} />
                  </button>
                  <button
                    type="button"
                    onClick={() => remove(note.id)}
                    className={`h-6 flex items-center justify-center rounded text-xs ${
                      confirmDeleteId === note.id ? "px-2 bg-red-500 text-white" : "w-6 text-gray-400 hover:text-red-600 hover:bg-white"
                    }`}
                    aria-label="Usuń notatkę"
                  >
                    {confirmDeleteId === note.id ? "Usuń?" : <Trash2 size={12} />}
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      ))}

      <div className="flex items-end gap-2">
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) add() }}
          placeholder="Notatka do tej fazy (np. wynik testu, decyzja, obserwacja)…"
          rows={2}
          maxLength={5000}
          className="flex-1 text-sm rounded-[14px] border border-gray-200 px-3 py-2 resize-y focus:outline-none focus:ring-2 focus:ring-navy-300"
        />
        <button
          type="button"
          onClick={add}
          disabled={saving || !draft.trim()}
          className="h-9 px-3 rounded-full bg-navy-500 hover:bg-navy-600 text-white text-sm font-medium disabled:opacity-40"
        >
          Dodaj
        </button>
      </div>
    </div>
  )
}
