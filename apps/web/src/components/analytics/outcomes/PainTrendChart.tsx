"use client"

import { useMemo, useState } from "react"
import {
  ComposedChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  ReferenceDot,
  ResponsiveContainer,
} from "recharts"
import type { DailyPain, OutcomeMarker, PainSpike, PainWindow } from "@/lib/analytics/outcomes"

/** Kolory sprawdzone walidatorem palety (CVD ΔE ≥ 19, kontrast ≥ 3:1 na białym). */
const PAIN_COLOR = "#5488ee"
const VAS_COLOR = "#fb923c"
const SPIKE_COLOR = "#f87171"
const MARKER_COLOR = "#9CA3AF"
const WINDOW_COLOR = "#949ab2"

const DAY_MS = 24 * 60 * 60 * 1000
const toT = (day: string) => Date.parse(`${day}T12:00:00Z`)

const fmtTick = (t: number) =>
  new Date(t).toLocaleDateString("pl-PL", { day: "numeric", month: "short", timeZone: "UTC" })
const fmtLong = (t: number) =>
  new Date(t).toLocaleDateString("pl-PL", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })
const fmt1 = (x: number) => (Math.round(x * 10) / 10).toLocaleString("pl-PL", { maximumFractionDigits: 1 })

type Range = "30" | "90" | "all"
const RANGES: { key: Range; label: string }[] = [
  { key: "30", label: "30 dni" },
  { key: "90", label: "90 dni" },
  { key: "all", label: "Całość" },
]

type Row = { t: number; mean?: number; max?: number; n?: number; vas?: number }

interface Props {
  days: DailyPain[]
  vas: { date: string; score: number }[]
  markers: OutcomeMarker[]
  spikes: PainSpike[]
  baseline: PainWindow | null
  current: PainWindow | null
}

export function PainTrendChart({ days, vas, markers, spikes, baseline, current }: Props) {
  const [range, setRange] = useState<Range>(() => {
    if (!days.length) return "all"
    const span = (toT(days[days.length - 1].date) - toT(days[0].date)) / DAY_MS
    return span > 120 ? "90" : "all"
  })

  const { rows, domain, visibleMarkers, visibleSpikes } = useMemo(() => {
    const byT = new Map<number, Row>()
    for (const d of days) {
      byT.set(toT(d.date), { t: toT(d.date), mean: d.mean, max: d.n > 1 && d.max > d.mean ? d.max : undefined, n: d.n })
    }
    for (const v of vas) {
      const t = toT(v.date)
      byT.set(t, { ...(byT.get(t) ?? { t }), vas: v.score })
    }
    const all = [...byT.values()].sort((a, b) => a.t - b.t)
    const lastT = all.length ? all[all.length - 1].t : 0 // pusty zbiór → stan pusty poniżej
    const fromT = range === "all" ? (all[0]?.t ?? lastT) : lastT - Number(range) * DAY_MS
    const rowsIn = all.filter((r) => r.t >= fromT)
    const firstT = rowsIn[0]?.t ?? fromT
    // znaczniki tuż przed pierwszą oceną (≤14 dni) też pokazujemy — to zwykle start programu
    const markerFrom = range === "all" ? firstT - 14 * DAY_MS : fromT
    const vm = markers.filter((m) => toT(m.date) >= markerFrom && toT(m.date) <= lastT + DAY_MS)
    const lo = Math.min(firstT, ...vm.map((m) => toT(m.date)))
    const hi = Math.max(lastT, lo + DAY_MS)
    return {
      rows: rowsIn,
      domain: [lo - DAY_MS / 2, hi + DAY_MS / 2] as [number, number],
      visibleMarkers: vm,
      visibleSpikes: spikes.filter((s) => toT(s.date) >= fromT),
    }
  }, [days, vas, markers, spikes, range])

  if (!days.length && !vas.length) {
    return (
      <div className="text-center py-10 text-gray-400">
        <p className="text-sm">Brak ocen bólu</p>
        <p className="text-xs mt-1">Pojawią się, gdy pacjent oceni ból po sesji albo wypełni kwestionariusz VAS</p>
      </div>
    )
  }

  type Pt = { x: number; y: number }
  const segment = (w: PainWindow | null): readonly [Pt, Pt] | null =>
    w && toT(w.to) >= domain[0]
      ? [
          { x: Math.max(toT(w.from), domain[0]), y: w.mean },
          { x: toT(w.to), y: w.mean },
        ] as const
      : null
  const baseSeg = segment(baseline)
  const curSeg = baseline && current && baseline.from !== current.from ? segment(current) : null
  const hasVas = vas.length > 0
  // kilka startów tego samego dnia (np. protokół + jego pierwsza faza) = jedna linia z kilkoma numerami
  const markerGroups: { date: string; numbers: number[] }[] = []
  visibleMarkers.forEach((m, i) => {
    const last = markerGroups[markerGroups.length - 1]
    if (last && last.date === m.date) last.numbers.push(i + 1)
    else markerGroups.push({ date: m.date, numbers: [i + 1] })
  })

  return (
    <div>
      {/* Legenda + zakres */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-4 h-0.5 rounded" style={{ background: PAIN_COLOR }} />
            Ból po sesji (średnia dnia)
          </span>
          {hasVas && (
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rotate-45" style={{ background: VAS_COLOR }} />
              Kwestionariusz VAS
            </span>
          )}
          {(baseSeg || curSeg) && (
            <span className="inline-flex items-center gap-1.5">
              <span className="w-4 border-t-2 border-dashed" style={{ borderColor: WINDOW_COLOR }} />
              Średnia wyjściowa / obecna
            </span>
          )}
          {visibleSpikes.length > 0 && (
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full ring-2 ring-white" style={{ background: SPIKE_COLOR }} />
              Skok bólu
            </span>
          )}
        </div>
        <div className="inline-flex rounded-lg border border-gray-200 p-0.5 text-xs" role="group" aria-label="Zakres wykresu">
          {RANGES.map((r) => (
            <button
              key={r.key}
              type="button"
              onClick={() => setRange(r.key)}
              aria-pressed={range === r.key}
              className={`px-2.5 py-1 rounded-md transition-colors ${
                range === r.key ? "bg-navy-50 text-navy-700 font-medium" : "text-gray-500 hover:text-gray-700"
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      <ResponsiveContainer width="100%" height={240}>
        <ComposedChart data={rows} margin={{ top: 18, right: 12, left: -6, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#252a40" />
          <XAxis
            dataKey="t"
            type="number"
            scale="time"
            domain={domain}
            tickFormatter={fmtTick}
            tick={{ fontSize: 11, fill: "#9CA3AF" }}
            axisLine={false}
            tickLine={false}
            minTickGap={24}
          />
          <YAxis
            domain={[0, 10]}
            ticks={[0, 2, 4, 6, 8, 10]}
            tick={{ fontSize: 11, fill: "#9CA3AF" }}
            axisLine={false}
            tickLine={false}
            width={34}
          />
          <Tooltip content={<PainTooltip />} cursor={{ stroke: "#424862", strokeWidth: 1 }} />

          {markerGroups.map((g) => (
            <ReferenceLine
              key={g.date}
              x={toT(g.date)}
              stroke={MARKER_COLOR}
              strokeDasharray="2 3"
              label={{ value: g.numbers.join(","), position: "top", fontSize: 10, fill: "#949ab2" }}
            />
          ))}

          {baseSeg && (
            <ReferenceLine segment={baseSeg} stroke={WINDOW_COLOR} strokeWidth={2} strokeDasharray="5 3" ifOverflow="extendDomain" />
          )}
          {curSeg && (
            <ReferenceLine segment={curSeg} stroke={WINDOW_COLOR} strokeWidth={2} strokeDasharray="5 3" ifOverflow="extendDomain" />
          )}

          <Line
            type="monotone"
            dataKey="mean"
            name="Ból po sesji"
            stroke={PAIN_COLOR}
            strokeWidth={2}
            connectNulls
            dot={{ r: 3.5, fill: PAIN_COLOR, stroke: "#171a2b", strokeWidth: 1.5 }}
            activeDot={{ r: 5, stroke: "#171a2b", strokeWidth: 2 }}
            isAnimationActive={false}
          />
          <Line
            dataKey="max"
            name="Maks. dnia"
            stroke="none"
            dot={{ r: 3, fill: "#171a2b", stroke: PAIN_COLOR, strokeWidth: 1.5 }}
            activeDot={false}
            isAnimationActive={false}
          />
          {hasVas && (
            <Line
              dataKey="vas"
              name="VAS"
              stroke={VAS_COLOR}
              strokeWidth={2}
              connectNulls
              dot={<Diamond />}
              activeDot={false}
              isAnimationActive={false}
            />
          )}

          {visibleSpikes.map((s) => (
            <ReferenceDot
              key={s.date}
              x={toT(s.date)}
              y={s.value}
              r={5}
              fill={SPIKE_COLOR}
              stroke="#171a2b"
              strokeWidth={2}
            />
          ))}
        </ComposedChart>
      </ResponsiveContainer>

      {visibleMarkers.length > 0 && (
        <ol className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-500">
          {visibleMarkers.map((m, i) => (
            <li key={`${m.date}-${i}`} className="inline-flex items-center gap-1.5">
              <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-gray-100 text-[10px] font-medium text-gray-600">
                {i + 1}
              </span>
              <span>
                {fmtTick(toT(m.date))} — {m.kind === "protocol" ? "protokół" : "program"} „{m.label}”
              </span>
            </li>
          ))}
        </ol>
      )}

      {/* Widok tabelaryczny (dostępność) */}
      {rows.length > 0 && (
        <details className="mt-3 text-xs">
          <summary className="cursor-pointer text-gray-500 hover:text-gray-700 select-none">Pokaż dane w tabeli</summary>
          <div className="mt-2 max-h-56 overflow-y-auto border border-gray-100 rounded-lg">
            <table className="w-full">
              <thead className="sticky top-0 bg-gray-50">
                <tr className="text-gray-500">
                  <th className="text-left font-medium px-3 py-1.5">Data</th>
                  <th className="text-right font-medium px-3 py-1.5">Średnia</th>
                  <th className="text-right font-medium px-3 py-1.5">Maks.</th>
                  <th className="text-right font-medium px-3 py-1.5">Oceny</th>
                  {hasVas && <th className="text-right font-medium px-3 py-1.5">VAS</th>}
                </tr>
              </thead>
              <tbody>
                {[...rows].reverse().map((r) => {
                  const d = days.find((x) => toT(x.date) === r.t)
                  return (
                    <tr key={r.t} className="border-t border-gray-50 text-gray-700">
                      <td className="px-3 py-1">{fmtLong(r.t)}</td>
                      <td className="px-3 py-1 text-right tabular-nums">{d ? fmt1(d.mean) : "—"}</td>
                      <td className="px-3 py-1 text-right tabular-nums">{d ? fmt1(d.max) : "—"}</td>
                      <td className="px-3 py-1 text-right tabular-nums">{d ? d.n : "—"}</td>
                      {hasVas && <td className="px-3 py-1 text-right tabular-nums">{r.vas !== undefined ? fmt1(r.vas) : "—"}</td>}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </details>
      )}
    </div>
  )
}

function Diamond(props: { cx?: number; cy?: number; value?: number | null }) {
  const { cx, cy, value } = props
  if (cx === undefined || cy === undefined || value === null || value === undefined) return <g />
  return (
    <path d={`M${cx},${cy - 5} L${cx + 5},${cy} L${cx},${cy + 5} L${cx - 5},${cy} Z`} fill={VAS_COLOR} stroke="#171a2b" strokeWidth={1.5} />
  )
}

function PainTooltip({
  active,
  payload,
}: {
  active?: boolean
  payload?: { payload: Row }[]
}) {
  if (!active || !payload?.length) return null
  const row = payload[0].payload
  return (
    <div className="bg-white border border-gray-200 rounded-lg px-3 py-2 shadow-sm text-xs space-y-0.5">
      <p className="text-gray-500">{fmtLong(row.t)}</p>
      {row.mean !== undefined && (
        <p className="text-gray-900">
          <span className="font-semibold">Ból po sesji: {fmt1(row.mean)}/10</span>
          {row.n && row.n > 1 ? (
            <span className="text-gray-500">
              {" "}
              (średnia z {row.n}, maks. {fmt1(row.max ?? row.mean)})
            </span>
          ) : null}
        </p>
      )}
      {row.vas !== undefined && <p className="font-semibold text-gray-900">Kwestionariusz VAS: {fmt1(row.vas)}/10</p>}
    </div>
  )
}
