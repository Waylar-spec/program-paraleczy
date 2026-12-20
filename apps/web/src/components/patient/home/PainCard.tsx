import Link from "next/link"
import { Minus, TrendingDown, TrendingUp, Activity } from "lucide-react"
import { addDays, daysBetween, type DayKey, type PainPoint, type PainTrend } from "@/lib/analytics/patient-progress"
import { HOME, formatVas, shortDayLabel } from "./format"

const W = 320
const H = 96
const PAD_LEFT = 22
const PAD_RIGHT = 8
const PAD_TOP = 8
const PAD_BOTTOM = 8

/** Opis kierunku — tylko to, co wynika z ocen pacjenta, bez interpretacji medycznej. */
function trendCopy(trend: PainTrend, points: number) {
  const { direction, recent, earlier } = trend
  switch (direction) {
    case "down":
      return {
        Icon: TrendingDown,
        color: HOME.success,
        title: "Ból spada",
        text: `Średnio ${formatVas(earlier!)} → ${formatVas(recent!)} w ostatnim tygodniu. Tak trzymaj!`,
      }
    case "up":
      return {
        Icon: TrendingUp,
        color: "#F5A524",
        title: "Ból jest ostatnio wyższy",
        text: `Średnio ${formatVas(earlier!)} → ${formatVas(recent!)} w ostatnim tygodniu. Jeśli Cię to niepokoi, napisz do fizjoterapeuty.`,
        chat: true,
      }
    case "stable":
      return {
        Icon: Minus,
        color: HOME.text2,
        title: "Ból na podobnym poziomie",
        text: `Średnio ${formatVas(recent!)}/10 w ostatnim tygodniu — bez wyraźnej zmiany.`,
      }
    default:
      return {
        Icon: Activity,
        color: HOME.text2,
        title: points === 0 ? "Jeszcze bez ocen bólu" : "Za mało ocen na trend",
        text:
          points === 0
            ? "Po każdej sesji oceniasz ból w skali 0–10. Tutaj zobaczysz, jak zmienia się z tygodnia na tydzień."
            : "Oceniaj ból po każdej sesji — po dwóch tygodniach pokażemy kierunek zmian.",
      }
  }
}

/** Ból po ćwiczeniach (VAS z `pain_after`) z ostatnich 4 tygodni. */
export function PainCard({
  series,
  trend,
  today,
  days = 28,
  kod,
}: {
  series: PainPoint[]
  trend: PainTrend
  today: DayKey
  days?: number
  kod: string
}) {
  const from = addDays(today, -(days - 1))
  const x = (day: DayKey) => PAD_LEFT + (daysBetween(from, day) / (days - 1)) * (W - PAD_LEFT - PAD_RIGHT)
  const y = (v: number) => PAD_TOP + (1 - v / 10) * (H - PAD_TOP - PAD_BOTTOM)
  const pts = series.map((p) => [x(p.day), y(p.value)] as const)
  const line = pts.map(([px, py], i) => `${i ? "L" : "M"}${px.toFixed(1)},${py.toFixed(1)}`).join(" ")
  const area =
    pts.length > 1
      ? `${line} L${pts[pts.length - 1][0].toFixed(1)},${H - PAD_BOTTOM} L${pts[0][0].toFixed(1)},${H - PAD_BOTTOM} Z`
      : ""
  const copy = trendCopy(trend, series.length)
  const latest = trend.latest

  return (
    <section className="rounded-[26px] p-5" style={{ background: HOME.card }} aria-labelledby="pain-title">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p id="pain-title" className="text-[10.5px] font-semibold uppercase tracking-[0.14em]" style={{ color: HOME.text3 }}>
            Ból po ćwiczeniach
          </p>
          <p className="mt-1 text-[12px]" style={{ color: HOME.text3 }}>
            Ostatnie 4 tygodnie · skala 0–10
          </p>
        </div>
        {latest && (
          <div className="text-right">
            <p className="text-[34px] leading-none tracking-[-0.04em] text-white tabular-nums">
              {formatVas(latest.value)}
              <span className="text-[16px]" style={{ color: HOME.text2 }}>/10</span>
            </p>
            <p className="mt-1.5 text-[11.5px]" style={{ color: HOME.text3 }}>
              {latest.day === today ? "dziś" : shortDayLabel(latest.day)}
            </p>
          </div>
        )}
      </div>

      {series.length > 0 && (
        <div className="mt-4">
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="block h-auto w-full"
            role="img"
            aria-label={`Wykres bólu: ${series.map((p) => `${shortDayLabel(p.day)} ${formatVas(p.value)}`).join(", ")}`}
          >
            <defs>
              <linearGradient id="painFill" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor={HOME.accent} stopOpacity="0.28" />
                <stop offset="100%" stopColor={HOME.accent} stopOpacity="0" />
              </linearGradient>
            </defs>
            {[0, 5, 10].map((v) => (
              <g key={v}>
                <text x={0} y={y(v) + 3.5} fontSize={10} fill={HOME.text3}>
                  {v}
                </text>
                <line
                  x1={PAD_LEFT - 6}
                  x2={W}
                  y1={y(v)}
                  y2={y(v)}
                  stroke="#fff"
                  strokeOpacity={v === 0 ? 0.1 : 0.05}
                  strokeDasharray={v === 0 ? undefined : "2 4"}
                />
              </g>
            ))}
            {area && <path d={area} fill="url(#painFill)" />}
            {pts.length > 1 && (
              <path d={line} fill="none" stroke={HOME.accent} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
            )}
            {pts.map(([px, py], i) => {
              const last = i === pts.length - 1
              return (
                <circle
                  key={i}
                  cx={px}
                  cy={py}
                  r={last ? 4.5 : 2.5}
                  fill={last ? HOME.accent : HOME.card}
                  stroke={HOME.accent}
                  strokeWidth={last ? 0 : 1.5}
                />
              )
            })}
          </svg>
          <div className="mt-1 flex justify-between pl-[7%] text-[11px]" style={{ color: HOME.text3 }}>
            <span>{shortDayLabel(from)}</span>
            <span>dziś</span>
          </div>
        </div>
      )}

      <div className="mt-4 flex gap-3 rounded-2xl p-3.5" style={{ background: HOME.cardSoft }}>
        <copy.Icon size={18} color={copy.color} className="mt-0.5 shrink-0" />
        <div className="min-w-0">
          <p className="text-[14px] font-semibold text-white">{copy.title}</p>
          <p className="mt-0.5 text-[13px] leading-snug" style={{ color: HOME.text2 }}>
            {copy.text}
          </p>
          {"chat" in copy && copy.chat && (
            <Link
              href={`/p/${kod}/czat`}
              prefetch={false}
              className="mt-2 inline-block text-[13px] font-semibold underline-offset-2 hover:underline"
              style={{ color: HOME.accent }}
            >
              Napisz na czacie →
            </Link>
          )}
        </div>
      </div>
    </section>
  )
}
