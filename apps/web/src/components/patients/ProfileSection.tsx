import { Suspense, type ReactNode } from "react"
import { ChevronDown } from "lucide-react"

/**
 * Zwinięta sekcja profilu pacjenta: tytuł i jedna linijka podsumowania, reszta po kliknięciu.
 * `action` (np. „Przypisz”) leży obok nagłówka, więc działa bez rozwijania.
 */
export function ProfileSection({
  title,
  summary,
  action,
  children,
}: {
  title: string
  summary?: ReactNode
  action?: ReactNode
  children: ReactNode
}) {
  return (
    <div className="relative border-t border-gray-200">
      <details className="group">
        <summary
          className={`flex cursor-pointer list-none items-start gap-2.5 rounded-lg py-5 outline-none focus-visible:ring-2 focus-visible:ring-navy-500 [&::-webkit-details-marker]:hidden ${action ? "pr-36" : ""}`}
        >
          <ChevronDown size={20} className="mt-1 shrink-0 -rotate-90 text-gray-500 transition-transform group-open:rotate-0" aria-hidden />
          <span className="min-w-0">
            <h2 className="text-[19px] font-semibold text-gray-900">{title}</h2>
            <span className="mt-0.5 block min-h-[1.4em] text-sm text-gray-600">
              <Suspense fallback="Wczytuję…">{summary}</Suspense>
            </span>
          </span>
        </summary>
        <div className="pb-8 pt-1">{children}</div>
      </details>
      {action ? <div className="absolute right-0 top-5">{action}</div> : null}
    </div>
  )
}
