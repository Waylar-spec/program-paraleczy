import { TrendingDown, TrendingUp, Minus, HelpCircle, CheckCircle2, CircleDashed, CircleSlash } from "lucide-react"
import type { Verdict } from "@/lib/analytics/outcomes"

/** Status zawsze z ikoną + tekstem (nigdy sam kolor). */
const VERDICT_STYLE: Record<Verdict, { label: string; cls: string }> = {
  improved: { label: "Poprawa", cls: "bg-green-50 text-green-700 border-green-200" },
  worsened: { label: "Pogorszenie", cls: "bg-red-50 text-red-700 border-red-200" },
  stable: { label: "Bez istotnej zmiany", cls: "bg-gray-50 text-gray-600 border-gray-200" },
  unknown: { label: "Za mało danych", cls: "bg-gray-50 text-gray-500 border-gray-200" },
}

/**
 * Ikona trendu zależy od kierunku wyniku (ból spada = strzałka w dół), a kolor od oceny.
 * `rising` = wynik rośnie.
 */
export function VerdictBadge({ verdict, rising }: { verdict: Verdict; rising?: boolean | null }) {
  const s = VERDICT_STYLE[verdict]
  const Icon =
    verdict === "unknown" ? HelpCircle : verdict === "stable" || rising == null ? Minus : rising ? TrendingUp : TrendingDown
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium ${s.cls}`}>
      <Icon size={12} aria-hidden />
      {s.label}
    </span>
  )
}

/** MCID: osiągnięty / nieosiągnięty / brak progu / za mało danych. */
export function McidBadge({ reached, hasThreshold }: { reached: boolean | null; hasThreshold: boolean }) {
  if (!hasThreshold) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-gray-200 bg-white px-2 py-0.5 text-xs text-gray-500">
        <CircleSlash size={12} aria-hidden />
        brak progu
      </span>
    )
  }
  if (reached === null) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-gray-200 bg-white px-2 py-0.5 text-xs text-gray-500">
        <CircleDashed size={12} aria-hidden />
        MCID: za mało danych
      </span>
    )
  }
  return reached ? (
    <span className="inline-flex items-center gap-1 rounded-full border border-navy-100 bg-navy-50 px-2 py-0.5 text-xs font-medium text-navy-700">
      <CheckCircle2 size={12} aria-hidden />
      MCID osiągnięty
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 rounded-full border border-gray-200 bg-white px-2 py-0.5 text-xs text-gray-600">
      <CircleDashed size={12} aria-hidden />
      MCID nieosiągnięty
    </span>
  )
}
