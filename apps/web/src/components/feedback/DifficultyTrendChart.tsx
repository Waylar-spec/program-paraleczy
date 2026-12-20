"use client"

import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceArea } from "recharts"
import { difficultyLabel, feelingLabel } from "@/lib/feedback"

export interface DifficultyPoint {
  date: string
  difficulty: number
  feeling: string | null
  programName: string | null
}

function formatDate(d: string) {
  return new Date(`${d}T12:00:00`).toLocaleDateString("pl-PL", { day: "numeric", month: "short" })
}

function TrendTooltip({ active, payload }: { active?: boolean; payload?: { payload: DifficultyPoint }[] }) {
  if (!active || !payload?.length) return null
  const p = payload[0].payload
  const feeling = feelingLabel(p.feeling)
  return (
    <div className="bg-white border border-gray-200 rounded-lg px-3 py-2 shadow-sm text-xs space-y-0.5">
      <p className="text-gray-500">
        {formatDate(p.date)}
        {p.programName ? ` · ${p.programName}` : ""}
      </p>
      <p className="font-semibold text-gray-900">
        {p.difficulty}/5 — {difficultyLabel(p.difficulty)}
      </p>
      {feeling && <p className="text-gray-600">Samopoczucie: {feeling}</p>}
    </div>
  )
}

/** Trudność sesji 1–5 w czasie; zielony pas = strefa docelowa (3 „W sam raz”). */
export function DifficultyTrendChart({ data }: { data: DifficultyPoint[] }) {
  return (
    <div className="h-40">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -20 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
          <ReferenceArea y1={2.5} y2={3.5} fill="#22c55e" fillOpacity={0.08} />
          <XAxis dataKey="date" tickFormatter={formatDate} tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
          <YAxis
            domain={[1, 5]}
            ticks={[1, 2, 3, 4, 5]}
            tick={{ fontSize: 11, fill: "#94a3b8" }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip content={<TrendTooltip />} />
          <Line
            type="linear"
            dataKey="difficulty"
            stroke="#1e3a5f"
            strokeWidth={2}
            dot={{ r: 3.5, fill: "#1e3a5f" }}
            activeDot={{ r: 5 }}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
