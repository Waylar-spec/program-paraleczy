"use client"

import { useEffect } from "react"
import Link from "next/link"
import { AlertTriangle, RotateCw } from "lucide-react"

interface Props {
  error: unknown
  retry: () => void
  backHref?: string
  backLabel?: string
}

/**
 * Wspólny widok błędu dla plików error.tsx. Zamiast białego ekranu całej strony
 * pokazuje kartę z ponowieniem — reszta layoutu (topbar, nawigacja) zostaje.
 */
export function RouteError({ error, retry, backHref, backLabel }: Props) {
  useEffect(() => {
    console.error(error)
  }, [error])

  // Błędy z Server Components mają `digest` — ten sam identyfikator jest w logach Vercela
  const digest =
    error instanceof Error && "digest" in error ? String((error as Error & { digest?: string }).digest ?? "") : ""

  return (
    <div className="bg-white rounded-[20px] border border-gray-200 p-8 text-center">
      <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-red-50">
        <AlertTriangle size={18} className="text-red-500" />
      </div>
      <h2 className="text-[19px] font-semibold text-gray-900">Coś poszło nie tak</h2>
      <p className="mt-1 text-sm text-gray-500">
        Nie udało się wczytać tej strony. Spróbuj ponownie — dane nie zostały utracone.
      </p>

      <div className="mt-5 flex items-center justify-center gap-2">
        <button
          onClick={() => retry()}
          className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-navy-600 text-white text-sm font-medium hover:bg-navy-700 transition-colors"
        >
          <RotateCw size={14} />
          Spróbuj ponownie
        </button>
        {backHref && (
          <Link
            href={backHref}
            prefetch={false}
            className="inline-flex items-center h-9 px-4 rounded-full border border-gray-300 bg-white text-sm text-gray-600 hover:bg-gray-50 transition-colors"
          >
            {backLabel ?? "Wróć"}
          </Link>
        )}
      </div>

      {digest && <p className="mt-4 text-xs text-gray-300">Kod błędu: {digest}</p>}
    </div>
  )
}
