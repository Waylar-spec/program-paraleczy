"use client"

import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine } from "recharts"

import type { VasPoint } from "@/lib/actions/adherence"

interface Props {
  data: VasPoint[]
}

const SESSION_COLOR = "#ef4444"
const SURVEY_COLOR = "#1e3a5f"

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("pl-PL", {
    day: "numeric",
    month: "short",
  })
}

function CustomTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean
  payload?: { value: number; dataKey: string }[]
  label?: string
}) {
  if (!active || !payload?.length) return null
  const date = label ? formatDate(label) : ""
  return (
    <div className="bg-white border border-gray-200 rounded-lg px-3 py-2 shadow-sm text-xs space-y-0.5">
      <p className="text-gray-500">{date}</p>
      {payload.map((p) => (
        <p key={p.dataKey} className="font-semibold text-gray-900">
          {p.dataKey === "survey" ? "Kwestionariusz VAS" : "Po sesji"}: {p.value}/10
        </p>
      ))}
    </div>
  )
}

export function VasChart({ data }: Props) {
  if (!data.length) {
    return (
      <div className="text-center py-8 text-gray-400">
        <p className="text-sm">Brak ocen bólu z ostatnich 90 dni</p>
        <p className="text-xs mt-1">Pojawią się, gdy pacjent oceni ból po sesji albo wypełni kwestionariusz VAS</p>
      </div>
    )
  }

  const hasSession = data.some((d) => d.session !== undefined)
  const hasSurvey = data.some((d) => d.survey !== undefined)

  return (
    <div>
      <div className="flex items-center gap-4 mb-2 text-xs text-gray-500">
        {hasSession && (
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full" style={{ background: SESSION_COLOR }} />
            Ból po sesji (średnia dnia)
          </span>
        )}
        {hasSurvey && (
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full" style={{ background: SURVEY_COLOR }} />
            Kwestionariusz VAS
          </span>
        )}
      </div>
      <ResponsiveContainer width="100%" height={200}>
        <LineChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
          <XAxis
            dataKey="date"
            tickFormatter={formatDate}
            tick={{ fontSize: 11, fill: "#9ca3af" }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            domain={[0, 10]}
            ticks={[0, 2, 4, 6, 8, 10]}
            tick={{ fontSize: 11, fill: "#9ca3af" }}
            axisLine={false}
            tickLine={false}
            width={28}
          />
          <Tooltip content={<CustomTooltip />} />
          <ReferenceLine
            y={3}
            stroke="#22c55e"
            strokeDasharray="4 2"
            label={{
              value: "Łagodny",
              position: "insideTopRight",
              fontSize: 10,
              fill: "#22c55e",
            }}
          />
          <ReferenceLine
            y={7}
            stroke="#ef4444"
            strokeDasharray="4 2"
            label={{
              value: "Silny",
              position: "insideTopRight",
              fontSize: 10,
              fill: "#ef4444",
            }}
          />
          {hasSession && (
            <Line
              type="monotone"
              dataKey="session"
              stroke={SESSION_COLOR}
              strokeWidth={2}
              connectNulls
              dot={{ fill: SESSION_COLOR, r: 3, strokeWidth: 0 }}
              activeDot={{ r: 5 }}
            />
          )}
          {hasSurvey && (
            <Line
              type="monotone"
              dataKey="survey"
              stroke={SURVEY_COLOR}
              strokeWidth={2}
              connectNulls
              dot={{ fill: SURVEY_COLOR, r: 4, strokeWidth: 0 }}
              activeDot={{ r: 5 }}
            />
          )}
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
