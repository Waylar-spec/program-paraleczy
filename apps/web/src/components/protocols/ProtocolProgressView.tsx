import { CheckCircle2, Circle, Clock, AlertTriangle, MinusCircle, HelpCircle, Stethoscope, SkipForward } from "lucide-react"
import type { CheckStatus, PhaseProgress, ProtocolProgress, ReadinessLevel } from "@/lib/analytics/protocol-progress"
import type { PhaseNote } from "@/lib/actions/protocol-progress"
import { PhaseMoveButtons } from "./PhaseMoveButtons"
import { PhaseNotes } from "./PhaseNotes"
import { days, daysBetween, fmtDay, fmtDayFull, fmtRange, weeks } from "./progress-format"

type Props = {
  progress: ProtocolProgress
  notes: PhaseNote[]
  notesAvailable: boolean
}

export const READINESS_STYLE: Record<ReadinessLevel, string> = {
  ready: "bg-green-50 text-green-700 border-green-200",
  almost: "bg-amber-50 text-amber-700 border-amber-200",
  not_ready: "bg-gray-50 text-gray-600 border-gray-200",
  not_started: "bg-gray-50 text-gray-500 border-gray-200",
  completed: "bg-navy-50 text-navy-700 border-navy-100",
}

const CHECK_ICON: Record<CheckStatus, { icon: typeof CheckCircle2; cls: string; label: string }> = {
  met: { icon: CheckCircle2, cls: "text-green-600", label: "spełnione" },
  warn: { icon: AlertTriangle, cls: "text-amber-500", label: "uwaga" },
  not_met: { icon: MinusCircle, cls: "text-red-500", label: "niespełnione" },
  unknown: { icon: HelpCircle, cls: "text-gray-400", label: "brak danych" },
  manual: { icon: Stethoscope, cls: "text-navy-400", label: "ocena kliniczna" },
}

function painLabel(avg: number | null, max: number | null) {
  if (avg === null) return "—"
  return max !== null && max !== avg ? `${avg} (maks. ${max})` : `${avg}`
}

function Stat({ label, value, hint, tone = "default" }: { label: string; value: string; hint?: string; tone?: "default" | "good" | "warn" | "bad" }) {
  const toneCls = tone === "good" ? "text-green-700" : tone === "warn" ? "text-amber-600" : tone === "bad" ? "text-red-600" : "text-gray-900"
  return (
    <div className="rounded-lg border border-gray-100 bg-gray-50/60 px-3 py-2.5">
      <p className="text-[11px] text-gray-500">{label}</p>
      <p className={`text-lg font-semibold leading-tight mt-0.5 ${toneCls}`}>{value}</p>
      {hint && <p className="text-[11px] text-gray-400 mt-0.5">{hint}</p>}
    </div>
  )
}

function adherenceTone(v: number | null) {
  if (v === null) return "default" as const
  return v >= 70 ? "good" as const : v >= 50 ? "warn" as const : "bad" as const
}

function painTone(v: number | null) {
  if (v === null) return "default" as const
  return v <= 3 ? "good" as const : v <= 5 ? "warn" as const : "bad" as const
}

function PhaseIcon({ phase }: { phase: PhaseProgress }) {
  if (phase.status === "done") return <CheckCircle2 size={18} className="text-green-500" />
  if (phase.status === "current") return <Clock size={18} className="text-navy-500" />
  if (phase.status === "skipped") return <SkipForward size={16} className="text-gray-300" />
  return <Circle size={18} className="text-gray-300" />
}

export function ProtocolProgressView({ progress: p, notes, notesAvailable }: Props) {
  const isCompleted = p.status === "completed"
  const cur = p.current
  const prevPhase = p.currentIndex > 0 ? p.phases[p.currentIndex - 1] : null
  const notesByPhase = new Map<string, PhaseNote[]>()
  for (const n of notes) notesByPhase.set(n.phase_id, [...(notesByPhase.get(n.phase_id) ?? []), n])

  const protocolPct = p.totalWeeks > 0 ? Math.min(100, Math.max(0, Math.round(((p.protocolWeek - 1) / p.totalWeeks) * 100))) : 0

  return (
    <div className="space-y-4">
      {/* Bieżąca faza */}
      <div className="bg-white rounded-xl border border-gray-200 p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-medium text-gray-400 uppercase tracking-wide">
              {isCompleted
                ? "Protokół zakończony"
                : cur
                ? `Faza ${p.currentIndex + 1} z ${p.phases.length}`
                : "Brak aktywnej fazy"}
            </p>
            <h2 className="text-lg font-semibold text-gray-900 mt-0.5">
              {isCompleted ? p.customName || p.protocolName : cur?.phase.name ?? "—"}
            </h2>
            {cur && (
              <p className="text-sm text-gray-500 mt-1">
                Dzień {cur.day} z {cur.plannedDays} · tydzień {cur.week} z {cur.phase.durationWeeks}
                {cur.phase.actualStart && <> · w fazie od {fmtDayFull(cur.phase.actualStart)}</>}
              </p>
            )}
          </div>
          <PhaseMoveButtons
            patientProtocolId={p.patientProtocolId}
            isCompleted={isCompleted}
            currentPhaseName={isCompleted ? p.phases.at(-1)?.name ?? null : cur?.phase.name ?? null}
            previousPhaseName={prevPhase?.name ?? null}
            nextPhaseName={p.next?.name ?? null}
            readinessLabel={p.readiness.label}
            ready={p.readiness.level === "ready"}
          />
        </div>

        {cur && (
          <>
            <div className="mt-4">
              <div className="h-2 rounded-full bg-gray-100 overflow-hidden">
                <div
                  className={`h-full rounded-full ${cur.overdueDays > 0 ? "bg-amber-400" : "bg-navy-500"}`}
                  style={{ width: `${Math.min(100, Math.round((cur.day / cur.plannedDays) * 100))}%` }}
                />
              </div>
              {cur.overdueDays > 0 && (
                <p className="text-xs text-amber-600 mt-1.5">
                  Faza trwa {days(cur.overdueDays)} dłużej niż planowano ({weeks(cur.phase.durationWeeks)}).
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-4">
              <Stat label="Wykonane ćwiczenia · 7 dni" value={cur.adherence7 !== null ? `${cur.adherence7}%` : "—"} hint={cur.adherence7 !== null ? `${cur.activeDays7} dni z ćwiczeniami` : "brak programu fazy"} tone={adherenceTone(cur.adherence7)} />
              <Stat label="Ból po sesji · 7 dni" value={cur.pain7.avg !== null ? `${cur.pain7.avg}/10` : "—"} hint={cur.pain7.count ? `maks. ${cur.pain7.max}/10 · ${cur.pain7.count} ocen` : "brak ocen"} tone={painTone(cur.pain7.avg)} />
              <Stat label="Cała faza · ćwiczenia" value={cur.phase.adherencePct !== null ? `${cur.phase.adherencePct}%` : "—"} hint={`${cur.phase.activeDays} dni aktywnych`} tone={adherenceTone(cur.phase.adherencePct)} />
              <Stat label="Cała faza · ból" value={cur.phase.pain.avg !== null ? `${cur.phase.pain.avg}/10` : "—"} hint={cur.phase.pain.count ? `${cur.phase.pain.count} ocen` : "brak ocen"} tone={painTone(cur.phase.pain.avg)} />
            </div>
          </>
        )}
      </div>

      {/* Gotowość do przejścia */}
      {p.readiness.checks.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h3 className="font-semibold text-gray-900">
              {p.readiness.isFinalPhase ? "Gotowość do zakończenia protokołu" : "Gotowość do następnej fazy"}
            </h3>
            <span className={`text-xs font-medium px-2.5 py-1 rounded-full border ${READINESS_STYLE[p.readiness.level]}`}>
              {p.readiness.label}
            </span>
          </div>

          <ul className="divide-y divide-gray-50">
            {p.readiness.checks.map((c) => {
              const ic = CHECK_ICON[c.status]
              const Icon = ic.icon
              return (
                <li key={c.key} className="flex items-start gap-2.5 py-2">
                  <Icon size={16} className={`${ic.cls} shrink-0 mt-0.5`} aria-label={ic.label} />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-gray-800">{c.label}</p>
                    {c.detail && <p className="text-xs text-gray-400 mt-0.5">{c.detail}</p>}
                  </div>
                  {c.fromCriteria && (
                    <span className="shrink-0 text-[10px] text-gray-400 uppercase tracking-wide mt-1">kryterium</span>
                  )}
                </li>
              )
            })}
          </ul>
          <p className="text-[11px] text-gray-400 mt-3 leading-relaxed">
            Podpowiedź z danych aplikacji (czas fazy, odsetek wykonanych ćwiczeń, ból zgłaszany po sesjach).
            Punkty oznaczone stetoskopem wymagają oceny w gabinecie — decyzja o zmianie fazy należy do Ciebie.
          </p>
        </div>
      )}

      {/* Oś faz */}
      <div className="bg-white rounded-xl border border-gray-200 p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
          <h3 className="font-semibold text-gray-900">Przebieg faz</h3>
          <p className="text-xs text-gray-500">
            Start {fmtDayFull(p.startDate)} ·{" "}
            {isCompleted
              ? "zakończony"
              : p.protocolWeek > 0
              ? `tydzień ${p.protocolWeek} z ${p.totalWeeks}`
              : `start za ${days(daysBetween(p.today, p.startDate))}`}
          </p>
        </div>
        {!isCompleted && p.protocolWeek > 0 && (
          <div className="h-1 rounded-full bg-gray-100 overflow-hidden mb-4">
            <div className="h-full bg-navy-300 rounded-full" style={{ width: `${protocolPct}%` }} />
          </div>
        )}

        <ol className="space-y-3">
          {p.phases.map((ph) => {
            const phaseNotes = notesByPhase.get(ph.id) ?? []
            const plannedDays = ph.durationWeeks * 7
            const isCurrent = ph.status === "current"
            return (
              <li
                key={ph.id}
                className={`rounded-lg border ${isCurrent ? "border-navy-200 bg-navy-50/30" : "border-gray-100"} ${ph.status === "skipped" ? "opacity-60" : ""}`}
              >
                <details open={isCurrent || phaseNotes.length > 0} className="group">
                  <summary className="list-none cursor-pointer px-3 py-2.5 flex flex-wrap items-center gap-x-4 gap-y-1">
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <PhaseIcon phase={ph} />
                      <div className="min-w-0">
                        <p className={`text-sm font-medium truncate ${isCurrent ? "text-navy-800" : "text-gray-800"}`}>
                          {ph.index + 1}. {ph.name}
                        </p>
                        <p className="text-[11px] text-gray-400">
                          {ph.status === "skipped" ? "pominięta" : ph.status === "upcoming" ? "przed pacjentem" : ph.status === "done" ? "zakończona" : "bieżąca"}
                          {" · "}plan {weeks(ph.durationWeeks)}
                          {phaseNotes.length > 0 && ` · ${phaseNotes.length} ${phaseNotes.length === 1 ? "notatka" : "notatki"}`}
                        </p>
                      </div>
                    </div>

                    <dl className="grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-2 text-xs shrink-0">
                      <div className="w-24">
                        <dt className="text-gray-400">Plan</dt>
                        <dd className="text-gray-700">{ph.plannedStart ? fmtRange(ph.plannedStart, ph.plannedEnd) : "—"}</dd>
                      </div>
                      <div className="w-28">
                        <dt className="text-gray-400">{ph.status === "upcoming" ? "Prognoza" : "Rzeczywiście"}</dt>
                        <dd className="text-gray-700">
                          {ph.status === "upcoming"
                            ? ph.forecastStart ? `od ~${fmtDay(ph.forecastStart)}` : "—"
                            : ph.actualStart ? fmtRange(ph.actualStart, ph.actualEnd) : "—"}
                        </dd>
                      </div>
                      <div className="w-16">
                        <dt className="text-gray-400">Ćwiczenia</dt>
                        <dd className={ph.adherencePct === null ? "text-gray-400" : ph.adherencePct >= 70 ? "text-green-700" : ph.adherencePct >= 50 ? "text-amber-600" : "text-red-600"}>
                          {ph.adherencePct !== null ? `${ph.adherencePct}%` : "—"}
                        </dd>
                      </div>
                      <div className="w-20">
                        <dt className="text-gray-400">Ból śr.</dt>
                        <dd className="text-gray-700">{painLabel(ph.pain.avg, ph.pain.max)}</dd>
                      </div>
                    </dl>
                  </summary>

                  <div className="px-3 pb-3 pt-1 space-y-3 border-t border-gray-100">
                    {ph.daysSpent !== null && (
                      <p className="text-xs text-gray-500 pt-2">
                        Czas w fazie: {days(ph.daysSpent)} z planowanych {plannedDays}
                        {ph.daysSpent > plannedDays && <span className="text-amber-600"> (+{ph.daysSpent - plannedDays})</span>}
                        {ph.itemsCount > 0 && <> · program: {ph.itemsCount} ćwiczeń</>}
                      </p>
                    )}
                    {ph.rules.criteria.length > 0 && !isCurrent && (
                      <div className="pt-1">
                        <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wide mb-1">{ph.rules.criteriaTitle}</p>
                        <ul className="text-xs text-gray-600 space-y-0.5 list-disc pl-4">
                          {ph.rules.criteria.map((c, i) => <li key={i}>{c.text}</li>)}
                        </ul>
                      </div>
                    )}
                    <div className="pt-1">
                      <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wide mb-1.5">Notatki klinicysty</p>
                      <PhaseNotes
                        patientProtocolId={p.patientProtocolId}
                        phaseId={ph.id}
                        initialNotes={phaseNotes}
                        available={notesAvailable}
                      />
                    </div>
                  </div>
                </details>
              </li>
            )
          })}
        </ol>
      </div>
    </div>
  )
}
