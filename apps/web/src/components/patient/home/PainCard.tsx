import Link from "next/link"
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
        title: "Ból spada",
        text: `Średnio ${formatVas(recent!)}/10 w ostatnim tygodniu, wcześniej ${formatVas(earlier!)}. Tak trzymaj!`,
      }
    case "up":
      return {
        title: "Ból jest ostatnio wyższy",
        text: `Średnio ${formatVas(recent!)}/10 w ostatnim tygodniu, wcześniej ${formatVas(earlier!)}. Jeśli Cię to niepokoi, napisz do fizjoterapeuty.`,
        chat: true,
      }
    case "stable":
      return {
        title: "Ból na podobnym poziomie",
        text: `Średnio ${formatVas(recent!)}/10 w ostatnim tygodniu, bez wyraźnej zmiany.`,
      }
    default:
      return {
        title: points === 0 ? "Jeszcze bez ocen bólu" : "Za mało ocen na trend",
        text:
          points === 0
            ? "Po każdej sesji oceniasz ból w skali 0–10. Tutaj zobaczysz, jak zmienia się z tygodnia na tydzień."
            : "Oceniaj ból po każdej sesji, a po dwóch tygodniach pokażemy kierunek zmian.",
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

  return (
    <section aria-labelledby="pain-title">
      <h3 id="pain-title" className="text-[17px] font-semibold text-gray-900">Ból po ćwiczeniach</h3>
      <p className="mt-1 text-[15px] leading-[21px] text-gray-600">
        <span className="font-medium text-gray-900">{copy.title}.</span> {copy.text}
        {"chat" in copy && copy.chat && (
          <>
            {" "}
            <Link href={`/p/${kod}/czat`} prefetch={false} className="font-medium text-navy-600 underline-offset-2 hover:underline">
              Napisz na czacie
            </Link>
          </>
        )}
      </p>

      {series.length > 0 && (
        <div className="mt-4">
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="block h-auto w-full"
            role="img"
            aria-label={`Wykres bólu: ${series.map((p) => `${shortDayLabel(p.day)} ${formatVas(p.value)}`).join(", ")}`}
          >
            {[0, 5, 10].map((v) => (
              <g key={v}>
                <text x={0} y={y(v) + 3.5} fontSize={11} fill={HOME.text3}>
                  {v}
                </text>
                <line
                  x1={PAD_LEFT - 6}
                  x2={W}
                  y1={y(v)}
                  y2={y(v)}
                  stroke={HOME.line}
                  strokeDasharray={v === 0 ? undefined : "2 4"}
                />
              </g>
            ))}
            {area && <path d={area} fill={HOME.accent} fillOpacity={0.1} />}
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
                  fill={last ? HOME.accent : HOME.bg}
                  stroke={HOME.accent}
                  strokeWidth={last ? 0 : 1.5}
                />
              )
            })}
          </svg>
          <div className="mt-1 flex justify-between pl-[7%] text-[13px] text-gray-500">
            <span>{shortDayLabel(from)}</span>
            <span>dziś</span>
          </div>
        </div>
      )}

    </section>
  )
}
