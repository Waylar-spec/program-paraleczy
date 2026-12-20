"use client"

import { useEffect, useState, useTransition } from "react"
import { Check, MessageSquarePlus, X } from "lucide-react"
import { submitSessionFeedback } from "@/lib/actions/feedback"
import { COMMENT_MAX, DIFFICULTY_LEVELS, FEELINGS, type Feeling } from "@/lib/feedback"
import { FB } from "./theme"

export interface SessionFeedbackValue {
  difficulty: number
  feeling: Feeling | null
  comment: string | null
}

export interface SessionFeedbackFormProps {
  /** 8-znakowy kod dostępu pacjenta. */
  kod: string
  /** patient_programs.id — sesja, której dotyczy ocena. */
  programId: string
  /**
   * "sheet" (domyślnie): pełnoekranowa nakładka z panelem od dołu — na ekran końca treningu.
   * "inline": sama karta, do osadzenia w istniejącym widoku.
   */
  variant?: "sheet" | "inline"
  /** Wcześniejsza ocena z dzisiaj (z getTodaySessionFeedback) — formularz ją uzupełni. */
  initial?: Partial<SessionFeedbackValue> | null
  /** Po zapisie (po krótkim potwierdzeniu). */
  onDone?: (value: SessionFeedbackValue) => void
  /** Pacjent pominął ocenę. Bez tej funkcji przycisk „Pomiń” jest ukryty. */
  onSkip?: () => void
  /** z-index nakładki; odtwarzacz treningu ma z-[60]. */
  zIndex?: number
}

const ZONE_COLOR: Record<number, string> = {
  1: "#6B7280",
  2: "#9CA3AF",
  3: "#22C55E",
  4: "#F59E0B",
  5: FB.accent,
}

export function SessionFeedbackForm({
  kod,
  programId,
  variant = "sheet",
  initial,
  onDone,
  onSkip,
  zIndex = 70,
}: SessionFeedbackFormProps) {
  const [difficulty, setDifficulty] = useState<number | null>(initial?.difficulty ?? null)
  const [feeling, setFeeling] = useState<Feeling | null>(initial?.feeling ?? null)
  const [comment, setComment] = useState(initial?.comment ?? "")
  const [showComment, setShowComment] = useState(!!initial?.comment)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const [pending, startTransition] = useTransition()

  const value: SessionFeedbackValue | null =
    difficulty === null ? null : { difficulty, feeling, comment: comment.trim() || null }

  useEffect(() => {
    if (!saved || !value) return
    const t = setTimeout(() => onDone?.(value), 1100)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- uruchamiamy raz, po zapisie
  }, [saved])

  function submit() {
    if (!value) return
    setError(null)
    startTransition(async () => {
      const res = await submitSessionFeedback(kod, { programId, ...value })
      if (res.ok) setSaved(true)
      else setError(res.error)
    })
  }

  const card = (
    <div
      className={`w-full max-w-md px-5 pt-5 text-white ${
        variant === "sheet" ? "rounded-t-[28px] sm:rounded-[28px] pb-[max(1.5rem,env(safe-area-inset-bottom))]" : "rounded-[28px] pb-5"
      }`}
      style={{ backgroundColor: FB.card }}
      role="dialog"
      aria-modal={variant === "sheet"}
      aria-labelledby="session-feedback-title"
    >
      {saved ? (
        <div className="py-8 flex flex-col items-center text-center" aria-live="polite">
          <div className="w-14 h-14 rounded-full flex items-center justify-center mb-4" style={{ backgroundColor: "rgba(34,197,94,0.15)" }}>
            <Check size={28} className="text-green-400" />
          </div>
          <p className="text-lg font-semibold">Dziękujemy!</p>
          <p className="text-sm mt-1" style={{ color: FB.text2 }}>
            Twój fizjoterapeuta zobaczy tę ocenę.
          </p>
        </div>
      ) : (
        <>
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 id="session-feedback-title" className="text-lg font-semibold leading-tight">
                Jak poszedł trening?
              </h3>
              <p className="text-[13px] mt-1" style={{ color: FB.text2 }}>
                Dwa dotknięcia — Twój fizjoterapeuta to zobaczy i w razie potrzeby zmieni program.
              </p>
            </div>
            {onSkip && variant === "sheet" && (
              <button
                type="button"
                onClick={onSkip}
                className="w-9 h-9 -mr-1 rounded-full flex items-center justify-center shrink-0 hover:bg-white/10"
                aria-label="Zamknij bez oceny"
              >
                <X size={18} style={{ color: FB.text2 }} />
              </button>
            )}
          </div>

          {/* Trudność */}
          <p className="text-xs font-medium uppercase tracking-wider mt-5 mb-2" style={{ color: FB.text2 }}>
            Trudność
          </p>
          <div className="grid grid-cols-5 gap-1.5" role="radiogroup" aria-label="Trudność treningu">
            {DIFFICULTY_LEVELS.map((d) => {
              const active = difficulty === d.value
              return (
                <button
                  key={d.value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setDifficulty(d.value)}
                  className="h-[68px] rounded-2xl flex flex-col items-center justify-center gap-1.5 px-1 transition-all active:scale-95"
                  style={{
                    backgroundColor: active ? "#FFFFFF" : FB.surface,
                    color: active ? "#111111" : "#FFFFFF",
                    boxShadow: active ? "0 0 0 2px rgba(255,255,255,0.25)" : "none",
                  }}
                >
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: ZONE_COLOR[d.value] }} aria-hidden />
                  <span className="text-[11.5px] font-medium leading-tight text-center">{d.label}</span>
                </button>
              )
            })}
          </div>

          {/* Samopoczucie */}
          <p className="text-xs font-medium uppercase tracking-wider mt-5 mb-2" style={{ color: FB.text2 }}>
            Samopoczucie po treningu <span className="normal-case tracking-normal">(opcjonalnie)</span>
          </p>
          <div className="grid grid-cols-3 gap-1.5 p-1 rounded-full" style={{ backgroundColor: FB.surface }} role="radiogroup" aria-label="Samopoczucie po treningu">
            {FEELINGS.map((f) => {
              const active = feeling === f.value
              return (
                <button
                  key={f.value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setFeeling(active ? null : f.value)}
                  className="h-10 rounded-full text-sm font-medium transition-colors"
                  style={{
                    backgroundColor: active ? (f.value === "worse" ? FB.accent : "#FFFFFF") : "transparent",
                    color: active ? (f.value === "worse" ? "#FFFFFF" : "#111111") : "#FFFFFF",
                  }}
                >
                  {f.label}
                </button>
              )
            })}
          </div>

          {/* Komentarz */}
          {showComment ? (
            <div className="mt-4">
              <textarea
                value={comment}
                onChange={(e) => setComment(e.target.value.slice(0, COMMENT_MAX))}
                rows={3}
                autoFocus
                placeholder="Np. kolano bolało przy przysiadzie…"
                aria-label="Komentarz do fizjoterapeuty"
                className="w-full rounded-2xl px-4 py-3 text-[15px] text-white placeholder:text-white/30 outline-none focus:ring-2 focus:ring-white/20 resize-none"
                style={{ backgroundColor: FB.surface }}
              />
              <p className="text-[11px] text-right mt-1" style={{ color: FB.text2 }}>
                {comment.length}/{COMMENT_MAX}
              </p>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setShowComment(true)}
              className="mt-4 inline-flex items-center gap-2 text-sm font-medium hover:text-white"
              style={{ color: FB.text2 }}
            >
              <MessageSquarePlus size={16} />
              Napisz do fizjoterapeuty
            </button>
          )}

          {error && (
            <p className="text-sm mt-3" style={{ color: FB.accent }} role="alert">
              {error}
            </p>
          )}

          <div className="mt-5 flex items-center gap-2">
            {onSkip && (
              <button
                type="button"
                onClick={onSkip}
                className="h-12 px-5 rounded-full text-sm font-medium hover:bg-white/5"
                style={{ color: FB.text2 }}
              >
                Pomiń
              </button>
            )}
            <button
              type="button"
              onClick={submit}
              disabled={!value || pending}
              className="flex-1 h-12 rounded-full bg-white text-[#111111] font-semibold text-[15px] transition-opacity disabled:opacity-35"
            >
              {pending ? "Zapisywanie…" : "Wyślij"}
            </button>
          </div>
        </>
      )}
    </div>
  )

  if (variant === "inline") return card

  return (
    <div className="fixed inset-0 flex items-end sm:items-center justify-center bg-black/70 sm:p-4" style={{ zIndex }}>
      {card}
    </div>
  )
}
