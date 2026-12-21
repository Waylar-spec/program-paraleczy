import { ClipboardList, Info } from "lucide-react"
import { fmtDay, fmtNum, fmtSigned, type InstrumentOutcome, type ScorePoint } from "@/lib/analytics/outcomes"
import { McidBadge, VerdictBadge } from "./OutcomeBadges"

const LINE_COLOR = "#5488ee"

function directionLabel(d: InstrumentOutcome["instrument"]["direction"]) {
  return d === "higher_better" ? "wyższy = lepszy" : d === "lower_better" ? "niższy = lepszy" : "kierunek nieznany"
}

function scaleLabel(o: InstrumentOutcome) {
  const i = o.instrument
  if (i.key === "generic") return directionLabel(i.direction)
  return `${i.min}–${i.max}${i.unit === "%" ? "%" : " pkt"}, ${directionLabel(i.direction)}`
}

/** Mini wykres wyniku w czasie (SVG). Skala Y = pełny zakres instrumentu, żeby nie przesadzać zmian. */
function Sparkline({ points, min, max }: { points: ScorePoint[]; min: number; max: number }) {
  const W = 120
  const H = 36
  const P = 4
  if (points.length < 2) return <div className="w-[120px] h-9" aria-hidden />
  const lo = max > min ? min : Math.min(...points.map((p) => p.score))
  const hi = max > min ? max : Math.max(...points.map((p) => p.score))
  const t0 = Date.parse(points[0].completedAt)
  const t1 = Date.parse(points[points.length - 1].completedAt)
  const x = (p: ScorePoint) => (t1 > t0 ? P + ((Date.parse(p.completedAt) - t0) / (t1 - t0)) * (W - 2 * P) : W / 2)
  const y = (p: ScorePoint) => (hi > lo ? H - P - ((p.score - lo) / (hi - lo)) * (H - 2 * P) : H / 2)
  const d = points.map((p, i) => `${i ? "L" : "M"}${x(p).toFixed(1)},${y(p).toFixed(1)}`).join(" ")
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Trend wyniku" className="shrink-0">
      <line x1={P} x2={W - P} y1={H - P} y2={H - P} stroke="#252a40" />
      <path d={d} fill="none" stroke={LINE_COLOR} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
      {points.map((p) => (
        <circle key={p.responseId} cx={x(p)} cy={y(p)} r={2.5} fill={LINE_COLOR} stroke="#171a2b" strokeWidth={1}>
          <title>{`${fmtDay(p.date)}: ${fmtNum(p.score)}`}</title>
        </circle>
      ))}
    </svg>
  )
}

function InstrumentRow({ o }: { o: InstrumentOutcome }) {
  const unit = o.instrument.unit === "%" ? "%" : ""
  const name = o.instrument.key === "generic" ? o.surveyName : o.instrument.label
  return (
    <div className="border border-gray-100 rounded-lg">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-gray-900 truncate" title={o.surveyName}>
            {name}
            {o.instrument.key !== "generic" && <span className="ml-1.5 font-normal text-gray-400">{o.surveyName.replace(/^[^—–-]*[—–-]\s*/, "")}</span>}
          </p>
          <p className="text-xs text-gray-400">{scaleLabel(o)}</p>
        </div>
        <Sparkline points={o.points} min={o.instrument.min} max={o.instrument.max} />
        <div className="text-right">
          <p className="text-lg font-semibold text-gray-900 tabular-nums">
            {o.latest ? `${fmtNum(o.latest.score)}${unit}` : "—"}
          </p>
          <p className="text-[11px] text-gray-400 tabular-nums">
            {o.change && o.baseline
              ? `${fmtSigned(o.change.points)} od ${fmtDay(o.baseline.date)}`
              : o.latest
                ? `1 pomiar · ${fmtDay(o.latest.date)}`
                : "brak wyniku"}
          </p>
        </div>
        <div className="flex flex-col items-end gap-1">
          <VerdictBadge verdict={o.verdict} rising={o.change ? o.change.points > 0 : null} />
          <McidBadge reached={o.mcidReached} hasThreshold={!!o.instrument.mcid} />
        </div>
      </div>

      <details className="border-t border-gray-50 text-xs">
        <summary className="cursor-pointer select-none px-4 py-2 text-gray-500 hover:text-gray-700">
          Wyniki ({o.points.length}){o.skipped > 0 ? ` · ${o.skipped} niekompletne pominięte` : ""}
        </summary>
        <div className="px-4 pb-3 space-y-2">
          {o.points.length > 0 && (
            <table className="w-full">
              <thead>
                <tr className="text-gray-500">
                  <th className="text-left font-medium py-1">Data</th>
                  <th className="text-right font-medium py-1">Wynik</th>
                  <th className="text-right font-medium py-1">Zmiana od pierwszego</th>
                </tr>
              </thead>
              <tbody>
                {[...o.points].reverse().map((p) => (
                  <tr key={p.responseId} className="border-t border-gray-50 text-gray-700">
                    <td className="py-1">{fmtDay(p.date)}</td>
                    <td className="py-1 text-right tabular-nums font-medium">
                      {fmtNum(p.score)}
                      {unit}
                    </td>
                    <td className="py-1 text-right tabular-nums text-gray-500">
                      {o.baseline && p.responseId !== o.baseline.responseId ? fmtSigned(p.score - o.baseline.score) : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <p className="flex items-start gap-1.5 text-gray-400">
            <Info size={12} className="mt-0.5 shrink-0" aria-hidden />
            <span>
              {o.instrument.mcid
                ? `MCID ${fmtNum(o.instrument.mcid.value)} ${o.instrument.unit === "%" ? "pkt %" : "pkt"} — ${o.instrument.mcid.source}.`
                : "Brak zwalidowanego progu MCID dla tej wersji kwestionariusza."}
              {o.instrument.note ? ` ${o.instrument.note}` : ""}
            </span>
          </p>
        </div>
      </details>
    </div>
  )
}

export function QuestionnaireOutcomes({ instruments }: { instruments: InstrumentOutcome[] }) {
  if (!instruments.length) {
    return (
      <div className="text-center py-6 text-gray-400">
        <ClipboardList size={22} className="mx-auto mb-2 text-gray-300" aria-hidden />
        <p className="text-sm">Brak wypełnionych kwestionariuszy</p>
        <p className="text-xs mt-1">Wyniki pojawią się, gdy pacjent wypełni przypisaną ankietę (np. ODI, NDI, KOOS)</p>
      </div>
    )
  }
  return (
    <div className="space-y-2">
      {instruments.map((o) => (
        <InstrumentRow key={o.surveyId} o={o} />
      ))}
    </div>
  )
}
