"use client"

import { useState } from "react"

/**
 * Pole „Uwagi fizjoterapeuty” na raporcie. Nie jest zapisywane w bazie — trafia tylko na wydruk/PDF.
 * Na wydruku textarea zastępuje zwykły tekst (textarea przycina treść), a puste pole — linie do pisania ręcznie.
 */
export function ClinicianNotesField() {
  const [text, setText] = useState("")

  return (
    <div className="break-inside-avoid">
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={5}
        placeholder="Wpisz uwagi, zalecenia i plan na kolejne tygodnie — pojawią się na wydruku (nie są zapisywane)."
        className="print:hidden w-full rounded-[14px] border border-gray-200 p-3 text-[12px] leading-relaxed text-gray-800 focus:outline-none focus:ring-2 focus:ring-navy-300 resize-y"
      />
      {text.trim() ? (
        <p className="hidden print:block whitespace-pre-wrap text-[12px] leading-relaxed text-gray-800">{text}</p>
      ) : (
        <div className="hidden print:block space-y-6 pt-4">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="border-b border-gray-300" />
          ))}
        </div>
      )}
    </div>
  )
}
