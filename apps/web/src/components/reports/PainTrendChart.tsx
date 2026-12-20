import type { PainDay } from "@/lib/analytics/reports"

const W = 700
const H = 190
const PAD = { top: 10, right: 12, bottom: 24, left: 28 }
const NAVY = "#0F4C81"
const ORANGE = "#e05c2a"

function dayIndex(from: string, day: string) {
  return Math.round((Date.parse(`${day}T12:00:00Z`) - Date.parse(`${from}T12:00:00Z`)) / 86_400_000)
}

function shortDate(day: string) {
  const [, m, d] = day.split("-")
  return `${d}.${m}`
}

/** Wykres bólu (0–10) jako statyczny SVG — renderowany na serwerze, drukuje się bez JavaScriptu. */
export function PainTrendChart({ data, from, to }: { data: PainDay[]; from: string; to: string }) {
  if (!data.length) {
    return <p className="text-[12px] text-gray-400 py-4">Brak ocen bólu w tym okresie.</p>
  }

  const span = Math.max(1, dayIndex(from, to))
  const innerW = W - PAD.left - PAD.right
  const innerH = H - PAD.top - PAD.bottom
  const x = (day: string) => PAD.left + (dayIndex(from, day) / span) * innerW
  const y = (v: number) => PAD.top + innerH - (v / 10) * innerH

  const session = data.filter((d) => d.session !== undefined)
  const survey = data.filter((d) => d.survey !== undefined)
  const path = session.map((d, i) => `${i ? "L" : "M"}${x(d.date).toFixed(1)},${y(d.session!).toFixed(1)}`).join(" ")

  const ticks = [from, ...(span > 6 ? [new Date(Date.parse(`${from}T12:00:00Z`) + (span / 2) * 86_400_000).toISOString().slice(0, 10)] : []), to]

  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="img" aria-label="Ból w czasie, skala 0–10">
        {[0, 2, 4, 6, 8, 10].map((v) => (
          <g key={v}>
            <line x1={PAD.left} x2={W - PAD.right} y1={y(v)} y2={y(v)} stroke={v === 0 ? "#d1d5db" : "#f0f0f0"} strokeWidth={1} />
            <text x={PAD.left - 6} y={y(v) + 3} textAnchor="end" fontSize={9} fill="#9ca3af">
              {v}
            </text>
          </g>
        ))}
        {ticks.map((t) => (
          <text key={t} x={x(t)} y={H - 6} textAnchor={t === from ? "start" : t === to ? "end" : "middle"} fontSize={9} fill="#9ca3af">
            {shortDate(t)}
          </text>
        ))}
        {session.length > 1 && <path d={path} fill="none" stroke={NAVY} strokeWidth={1.75} strokeLinejoin="round" />}
        {session.map((d) => (
          <circle key={`s${d.date}`} cx={x(d.date)} cy={y(d.session!)} r={2.75} fill={NAVY}>
            <title>{`${shortDate(d.date)}: ${d.session} (po sesji)`}</title>
          </circle>
        ))}
        {survey.map((d) => (
          <rect key={`v${d.date}`} x={x(d.date) - 3} y={y(d.survey!) - 3} width={6} height={6} fill={ORANGE}>
            <title>{`${shortDate(d.date)}: ${d.survey} (VAS)`}</title>
          </rect>
        ))}
      </svg>
      <div className="flex gap-4 text-[10px] text-gray-500 mt-1">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block w-3 h-[2px]" style={{ background: NAVY }} /> Średni ból po sesji ćwiczeń
        </span>
        {survey.length > 0 && (
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block w-2 h-2" style={{ background: ORANGE }} /> Kwestionariusz VAS
          </span>
        )}
      </div>
    </div>
  )
}
