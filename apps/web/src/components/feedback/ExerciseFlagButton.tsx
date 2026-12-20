"use client"

import { useState, useTransition } from "react"
import { Flag, X } from "lucide-react"
import { toast } from "sonner"
import { flagExercise, unflagExercise } from "@/lib/actions/feedback"
import { EXERCISE_FLAGS, FLAG_NOTE_MAX, type ExerciseFlag } from "@/lib/feedback"
import { FB } from "./theme"

export interface ExerciseFlagButtonProps {
  /** 8-znakowy kod dostępu pacjenta. */
  kod: string
  /** patient_program_items.id */
  programItemId: string
  /** Nazwa ćwiczenia w nagłówku panelu. */
  exerciseName?: string
  /** Dzisiejsze flagi tego ćwiczenia (z getTodayExerciseFlags). */
  initialFlags?: ExerciseFlag[]
  /** Dzisiejsza notatka (z getTodayExerciseFlags). */
  initialNote?: string | null
  /** Po zapisie — aktualny zestaw flag. */
  onChange?: (flags: ExerciseFlag[]) => void
  /** "icon" — okrągły przycisk (np. w rogu odtwarzacza); "pill" — z napisem „Zgłoś”. */
  appearance?: "icon" | "pill"
  /** z-index panelu; odtwarzacz treningu ma z-[60]. */
  zIndex?: number
  className?: string
}

/** Zgłoszenie pojedynczego ćwiczenia: bolesne / za trudne / za łatwe / nie rozumiem. */
export function ExerciseFlagButton({
  kod,
  programItemId,
  exerciseName,
  initialFlags = [],
  initialNote = null,
  onChange,
  appearance = "icon",
  zIndex = 75,
  className = "",
}: ExerciseFlagButtonProps) {
  const [saved, setSaved] = useState<ExerciseFlag[]>(initialFlags)
  const [savedNote, setSavedNote] = useState(initialNote ?? "")
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState<ExerciseFlag[]>(initialFlags)
  const [note, setNote] = useState(initialNote ?? "")
  const [pending, startTransition] = useTransition()

  const flagged = saved.length > 0

  function openSheet() {
    setDraft(saved)
    setNote(savedNote)
    setOpen(true)
  }

  function toggle(f: ExerciseFlag) {
    setDraft((d) => (d.includes(f) ? d.filter((x) => x !== f) : [...d, f]))
  }

  function save() {
    const added = draft.filter((f) => !saved.includes(f))
    const removed = saved.filter((f) => !draft.includes(f))
    const noteChanged = note.trim() !== savedNote.trim()
    // Notatka jest przy każdej fladze — przy zmianie notatki zapisujemy ponownie wszystkie zaznaczone.
    const toUpsert = noteChanged ? draft : added
    if (!toUpsert.length && !removed.length) {
      setOpen(false)
      return
    }
    startTransition(async () => {
      const results = await Promise.all([
        ...toUpsert.map((flag) => flagExercise(kod, { programItemId, flag, note: note.trim() || null })),
        ...removed.map((flag) => unflagExercise(kod, { programItemId, flag })),
      ])
      const failed = results.find((r) => !r.ok)
      if (failed && !failed.ok) {
        toast.error(failed.error)
        return
      }
      setSaved(draft)
      setSavedNote(note.trim())
      setOpen(false)
      onChange?.(draft)
      if (draft.length) toast.success("Zgłoszone — fizjoterapeuta to zobaczy")
    })
  }

  return (
    <>
      <button
        type="button"
        onClick={openSheet}
        aria-label={flagged ? "Zmień zgłoszenie ćwiczenia" : "Zgłoś problem z ćwiczeniem"}
        className={
          appearance === "icon"
            ? `relative w-11 h-11 rounded-full flex items-center justify-center bg-white/10 hover:bg-white/15 text-white ${className}`
            : `relative h-9 px-3.5 rounded-full inline-flex items-center gap-1.5 text-sm font-medium bg-white/10 hover:bg-white/15 text-white ${className}`
        }
        style={flagged ? { backgroundColor: "rgba(216,50,60,0.18)", color: FB.accent } : undefined}
      >
        <Flag size={appearance === "icon" ? 18 : 15} className={flagged ? "fill-current" : ""} />
        {appearance === "pill" && <span>{flagged ? "Zgłoszone" : "Zgłoś"}</span>}
      </button>

      {open && (
        <div
          className="fixed inset-0 flex items-end sm:items-center justify-center bg-black/70 sm:p-4"
          style={{ zIndex }}
          onClick={(e) => e.target === e.currentTarget && !pending && setOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-t-[28px] sm:rounded-[28px] px-5 pt-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-white"
            style={{ backgroundColor: FB.card }}
            role="dialog"
            aria-modal
            aria-labelledby="exercise-flag-title"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 id="exercise-flag-title" className="text-lg font-semibold leading-tight">
                  Co jest nie tak?
                </h3>
                {exerciseName && (
                  <p className="text-[13px] mt-1 truncate" style={{ color: FB.text2 }}>
                    {exerciseName}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="w-9 h-9 -mr-1 rounded-full flex items-center justify-center shrink-0 hover:bg-white/10"
                aria-label="Zamknij"
              >
                <X size={18} style={{ color: FB.text2 }} />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 mt-5" role="group" aria-label="Rodzaj problemu">
              {EXERCISE_FLAGS.map((f) => {
                const active = draft.includes(f.value)
                const danger = f.value === "painful"
                return (
                  <button
                    key={f.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggle(f.value)}
                    className="h-14 rounded-2xl text-[15px] font-medium transition-all active:scale-[0.97]"
                    style={{
                      backgroundColor: active ? (danger ? FB.accent : "#FFFFFF") : FB.surface,
                      color: active ? (danger ? "#FFFFFF" : "#111111") : "#FFFFFF",
                    }}
                  >
                    {f.label}
                  </button>
                )
              })}
            </div>

            <input
              value={note}
              onChange={(e) => setNote(e.target.value.slice(0, FLAG_NOTE_MAX))}
              placeholder="Notatka, np. gdzie boli (opcjonalnie)"
              aria-label="Notatka do zgłoszenia"
              className="mt-3 w-full h-12 rounded-2xl px-4 text-[15px] text-white placeholder:text-white/30 outline-none focus:ring-2 focus:ring-white/20"
              style={{ backgroundColor: FB.surface }}
            />

            <button
              type="button"
              onClick={save}
              disabled={pending || (!draft.length && !saved.length)}
              className="mt-5 w-full h-12 rounded-full bg-white text-[#111111] font-semibold text-[15px] disabled:opacity-35"
            >
              {pending ? "Zapisywanie…" : draft.length || !saved.length ? "Zgłoś" : "Usuń zgłoszenie"}
            </button>
          </div>
        </div>
      )}
    </>
  )
}
