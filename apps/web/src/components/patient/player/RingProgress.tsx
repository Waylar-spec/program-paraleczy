import type { ReactNode } from "react"

/** Circular progress with optional notches, so a multi-set exercise reads as
 * separate sets. Progress starts at 12 o'clock and runs clockwise. */
export function RingProgress({
  size = 46,
  stroke = 3,
  progress,
  color,
  track = "rgba(255,255,255,0.14)",
  segments,
  segmentColor,
  children,
}: {
  size?: number
  stroke?: number
  progress: number
  color: string
  track?: string
  /** Fractions (0–1, exclusive) of the way round to notch the ring at. */
  segments?: number[]
  segmentColor: string
  children?: ReactNode
}) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const dash = Math.max(0, Math.min(1, progress)) * c
  const notchInner = r - stroke / 2 - 0.5
  const notchOuter = r + stroke / 2 + 0.5
  const mid = size / 2
  return (
    <div className="relative shrink-0 flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="absolute inset-0 -rotate-90" aria-hidden>
        <circle cx={mid} cy={mid} r={r} stroke={track} strokeWidth={stroke} fill="none" />
        <circle
          cx={mid}
          cy={mid}
          r={r}
          stroke={color}
          strokeWidth={stroke}
          fill="none"
          strokeDasharray={`${dash} ${c}`}
          strokeLinecap={segments?.length ? "butt" : "round"}
          style={{ transition: "stroke-dasharray 200ms linear, stroke 300ms" }}
        />
        {segments?.map((f, i) => {
          const a = 2 * Math.PI * f
          return (
            <line
              key={i}
              x1={mid + notchInner * Math.cos(a)}
              y1={mid + notchInner * Math.sin(a)}
              x2={mid + notchOuter * Math.cos(a)}
              y2={mid + notchOuter * Math.sin(a)}
              stroke={segmentColor}
              strokeWidth={2}
            />
          )
        })}
      </svg>
      {children}
    </div>
  )
}
