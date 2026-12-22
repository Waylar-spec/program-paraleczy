"use client"

import { Printer } from "lucide-react"

export function PrintButton() {
  return (
    <button
      onClick={() => window.print()}
      className="h-9 px-4 rounded-full bg-navy-500 hover:bg-navy-600 text-white text-sm font-medium transition-colors inline-flex items-center gap-2"
    >
      <Printer size={15} />
      Drukuj / PDF
    </button>
  )
}

/** Wydruk programu otwiera się w nowej karcie albo w tej samej — cofnij, a gdy nie ma dokąd, zamknij kartę. */
export function BackButton() {
  return (
    <button
      onClick={() => (window.history.length > 1 ? window.history.back() : window.close())}
      className="inline-flex h-9 items-center rounded-full border border-gray-300 bg-white px-4 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
    >
      Wróć
    </button>
  )
}
