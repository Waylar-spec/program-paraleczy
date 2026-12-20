import { HOME } from "./format"

/** Pierścień postępu jak RingProgress w Fizjofy — SVG, bez JS po stronie klienta. */
export function Ring({
  size = 44,
  stroke = 4,
  progress,
  color = HOME.accent,
  track = "rgba(255,255,255,0.13)",
  children,
  label,
}: {
  size?: number
  stroke?: number
  /** 0–1 */
  progress: number
  color?: string
  track?: string
  children?: React.ReactNode
  /** Tekst dla czytników ekranu. */
  label?: string
}) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const p = Math.max(0, Math.min(1, progress))
  return (
    <div
      className="relative shrink-0 flex items-center justify-center"
      style={{ width: size, height: size }}
      role={label ? "img" : undefined}
      aria-label={label}
    >
      <svg width={size} height={size} className="absolute inset-0 -rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} stroke={track} strokeWidth={stroke} fill="none" />
        {p > 0 && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            stroke={color}
            strokeWidth={stroke}
            fill="none"
            strokeDasharray={`${p * c} ${c}`}
            strokeLinecap="round"
          />
        )}
      </svg>
      {children}
    </div>
  )
}
