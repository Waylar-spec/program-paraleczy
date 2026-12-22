"use client"

import { useState, type ReactNode } from "react"
import { Activity, Info } from "lucide-react"
import type { PatientAdherence } from "@/lib/analytics/adherence"
import { AdherenceKpis } from "./AdherenceKpis"
import { ActivityHeatmap } from "./ActivityHeatmap"
import { WeeklyAdherenceChart } from "./WeeklyAdherenceChart"
import { ExerciseAdherenceTable } from "./ExerciseAdherenceTable"
import { ProgramAdherenceList } from "./ProgramAdherenceList"
import { formatDay } from "./format"

const ALL = "all"

export function AdherencePanel({ data }: { data: PatientAdherence }) {
  const programs = data.all.programs
  const [scope, setScope] = useState<string>(ALL)

  if (programs.length === 0) {
    return (
      <div className="text-center py-8 text-gray-400">
        <Activity size={24} className="mx-auto mb-2 opacity-40" aria-hidden />
        <p className="text-sm">Pacjent nie ma jeszcze przypisanych programów ćwiczeń</p>
      </div>
    )
  }

  const report = scope === ALL ? data.all : data.byProgram[scope] ?? data.all
  const multi = programs.length > 1
  const upcoming = report.programs.filter((p) => p.phase === "upcoming")

  return (
    <div className="space-y-5">
      {multi && (
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Zakres statystyk">
          <ScopeButton active={scope === ALL} onClick={() => setScope(ALL)}>
            Wszystkie programy
          </ScopeButton>
          {programs.map((p) => (
            <ScopeButton key={p.id} active={scope === p.id} onClick={() => setScope(p.id)}>
              {p.name}
            </ScopeButton>
          ))}
        </div>
      )}

      {!report.hasPlan && upcoming.length > 0 && (
        <Note>
          Program zaczyna się {formatDay(upcoming[upcoming.length - 1].startDate, { day: "numeric", month: "long" })} — statystyki pojawią
          się po pierwszym dniu.
        </Note>
      )}
      {report.hasPlan && !report.hasActivity && (
        <Note>Pacjent nie zapisał jeszcze żadnego wykonanego ćwiczenia.</Note>
      )}
      {report.offPlanLogs > 0 && (
        <Note>
          {report.offPlanLogs} zapisanych ćwiczeń wykonano poza okresem programu (najczęściej po dacie końca) — widać je w
          kalendarzu, ale nie wliczają się do % planu. Jeśli pacjent ma ćwiczyć dalej, przedłuż program.
        </Note>
      )}

      {/* Bez ani jednego ćwiczenia wykresy byłyby puste — wystarczy zdanie. */}
      {!report.hasPlan && !report.hasActivity && upcoming.length === 0 && (
        <p className="text-sm text-gray-600">Statystyki pojawią się po pierwszym zapisanym treningu.</p>
      )}
      {report.hasActivity && (
        <>
          <AdherenceKpis report={report} />

          <div className="grid md:grid-cols-[auto_minmax(0,1fr)] gap-6 items-start">
            <ActivityHeatmap days={report.heatmap} />
            <WeeklyAdherenceChart weeks={report.weeks} />
          </div>

          <ExerciseAdherenceTable exercises={report.exercises} showProgram={scope === ALL && multi} />

          {scope === ALL && multi && <ProgramAdherenceList programs={report.programs} onSelect={setScope} />}

          <p className="flex items-start gap-1.5 text-xs text-gray-400 leading-snug">
            <Info size={12} className="mt-px shrink-0" aria-hidden />
            Plan = każde ćwiczenie raz dziennie od startu do końca programu. Dzisiejszy dzień liczy się dopiero po pierwszym
            zapisanym ćwiczeniu. Sesja = ćwiczenia z przerwami do 90 min.
          </p>
        </>
      )}
    </div>
  )
}

function ScopeButton({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={`text-xs px-2.5 py-1 rounded-full border transition-colors max-w-[220px] truncate ${
        active ? "bg-navy-500 border-navy-500 text-white" : "border-gray-200 text-gray-600 hover:bg-gray-50"
      }`}
    >
      {children}
    </button>
  )
}

function Note({ children }: { children: ReactNode }) {
  return <p className="text-xs text-gray-600 bg-navy-50 border border-navy-100 rounded-lg px-3 py-2 leading-snug">{children}</p>
}
