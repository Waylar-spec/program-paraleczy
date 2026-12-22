"use client"

import { forwardRef, useEffect, useImperativeHandle, useRef, useSyncExternalStore } from "react"
import { Bold, List, Send, X, Check } from "lucide-react"

export type ComposerHandle = { focus: () => void }

interface Props {
  value: string
  onChange: (value: string) => void
  onSubmit: () => void
  placeholder?: string
  disabled?: boolean
  /** Tryb edycji wysłanej wiadomości — inny przycisk i pasek „Edytujesz wiadomość”. */
  editing?: boolean
  onCancelEdit?: () => void
  /** Pasek z pogrubieniem i listą (panel klinicysty). */
  toolbar?: boolean
  maxLength?: number
  /** Poziomy margines (panel: px-6, aplikacja pacjenta: px-4). */
  inset?: string
  /** Linia nad polem (wyłączona, gdy nad nim jest wybór osoby). */
  divider?: boolean
}

const MAX_HEIGHT = 240 // ok. 10 linii, potem przewijanie w polu
const TOUCH_QUERY = "(pointer: coarse)"

function subscribeTouch(cb: () => void) {
  const mq = window.matchMedia(TOUCH_QUERY)
  mq.addEventListener("change", cb)
  return () => mq.removeEventListener("change", cb)
}

/**
 * Pole wiadomości: wiele linii, rośnie razem z tekstem.
 * Komputer: Enter wysyła, Shift+Enter = nowa linia.
 * Telefon (ekran dotykowy): Enter robi nową linię, wysyła się przyciskiem — jak w komunikatorach.
 */
export const MessageComposer = forwardRef<ComposerHandle, Props>(function MessageComposer(
  { value, onChange, onSubmit, placeholder, disabled, editing, onCancelEdit, toolbar, maxLength = 5000, inset = "px-6", divider = true },
  ref
) {
  const taRef = useRef<HTMLTextAreaElement>(null)
  const touch = useSyncExternalStore(subscribeTouch, () => window.matchMedia(TOUCH_QUERY).matches, () => false)

  useImperativeHandle(ref, () => ({ focus: () => taRef.current?.focus() }))

  // Auto-wysokość
  useEffect(() => {
    const ta = taRef.current
    if (!ta) return
    ta.style.height = "auto"
    ta.style.height = `${Math.min(ta.scrollHeight, MAX_HEIGHT)}px`
  }, [value])

  /** Owija zaznaczenie w **…** albo dodaje „- ” na początku zaznaczonych linii. */
  function format(kind: "bold" | "list") {
    const ta = taRef.current
    if (!ta) return
    const { selectionStart: s, selectionEnd: e } = ta
    let next: string
    let caretStart: number
    let caretEnd: number

    if (kind === "bold") {
      const sel = value.slice(s, e) || "tekst"
      next = value.slice(0, s) + `**${sel}**` + value.slice(e)
      caretStart = s + 2
      caretEnd = caretStart + sel.length
    } else {
      const lineStart = value.lastIndexOf("\n", s - 1) + 1
      const block = value.slice(lineStart, e)
      const listed = block
        .split("\n")
        .map((l) => (l.startsWith("- ") ? l : `- ${l}`))
        .join("\n")
      next = value.slice(0, lineStart) + listed + value.slice(e)
      caretStart = caretEnd = lineStart + listed.length
    }

    onChange(next)
    requestAnimationFrame(() => {
      ta.focus()
      ta.setSelectionRange(caretStart, caretEnd)
    })
  }

  const canSend = value.trim().length > 0 && !disabled

  return (
    <div className={`bg-white shrink-0 ${divider ? "border-t border-gray-200" : ""}`}>
      {editing && (
        <div className={`flex items-center justify-between ${inset} pt-3 text-xs text-navy-600`}>
          <span className="font-medium">Edytujesz wiadomość</span>
          <button type="button" onClick={onCancelEdit} className="inline-flex items-center gap-1 text-gray-500 hover:text-gray-700">
            <X size={12} /> Anuluj
          </button>
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (canSend) onSubmit()
        }}
        className={`flex items-end gap-3 ${inset} py-3`}
      >
        <div className="flex-1 rounded-[20px] border border-gray-200 bg-gray-50 focus-within:ring-1 focus-within:ring-navy-400 focus-within:bg-white transition-colors">
          <textarea
            ref={taRef}
            value={value}
            rows={1}
            maxLength={maxLength}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape" && editing) {
                e.preventDefault()
                onCancelEdit?.()
                return
              }
              if (e.key === "Enter" && !e.shiftKey && !touch && !e.nativeEvent.isComposing) {
                e.preventDefault()
                if (canSend) onSubmit()
              }
              if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "b" && toolbar) {
                e.preventDefault()
                format("bold")
              }
            }}
            placeholder={placeholder}
            className="block w-full resize-none bg-transparent px-4 py-2.5 text-[16px] leading-relaxed md:text-sm focus:outline-none"
          />
          {toolbar && (
            <div className="flex items-center gap-1 px-2 pb-1.5">
              <button
                type="button"
                onClick={() => format("bold")}
                title="Pogrubienie (Cmd+B)"
                className="p-1.5 rounded-md text-gray-400 hover:bg-gray-100 hover:text-gray-700"
              >
                <Bold size={14} />
              </button>
              <button
                type="button"
                onClick={() => format("list")}
                title="Lista punktowana"
                className="p-1.5 rounded-md text-gray-400 hover:bg-gray-100 hover:text-gray-700"
              >
                <List size={14} />
              </button>
              {!touch && (
                <span className="ml-auto pr-1 text-xs text-gray-300">
                  Enter — {editing ? "zapisz" : "wyślij"}, Shift+Enter — nowa linia
                </span>
              )}
            </div>
          )}
        </div>
        <button
          type="submit"
          disabled={!canSend}
          title={editing ? "Zapisz zmiany" : "Wyślij"}
          className="w-10 h-10 rounded-full bg-navy-500 hover:bg-navy-600 disabled:opacity-40 text-white flex items-center justify-center transition-colors shrink-0"
        >
          {editing ? <Check size={16} /> : <Send size={16} />}
        </button>
      </form>
    </div>
  )
})
