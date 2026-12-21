import Link from "next/link"
import { Check, ChevronDown, ChevronRight, Flag, Lock, Play, Sparkles } from "lucide-react"
import { loadProtocolProgress, phaseCriteria, type ProtocolProgress } from "@/lib/analytics/protocol-progress"
import { days, daysBetween, fmtDayLong, weeks } from "@/components/protocols/progress-format"
import { createServiceClient } from "@/lib/supabase/service"
import { loadPendingEasierRequests } from "@/lib/phase-requests"
import { EasierPhaseRequest } from "@/components/patient/EasierPhaseRequest"

// Widok pacjenta: gdzie jestem w rehabilitacji (faza N z M, tydzień X), co robię teraz,
// kiedy przejdę dalej i co mnie czeka. Komponent serwerowy — rozwijane sekcje to <details>.
// Ciemny styl jak strona główna pacjenta (Fizjofy): tło #0d0f1a, karty #171a2b/#141727,
// tekst #fff/#888, akcent #2d6ae0, sukces #4ADE80.

type Phase = {
  id: string
  order: number
  name: string
  description: string | null
  goals: string | null
  patient_intro: string | null
  rules: string | null
  duration_weeks: number
  template_id: string | null
}

type LinkedProgram = { id: string; name: string } | null

type PatientProtocol = {
  id: string
  status: string
  start_date: string
  custom_name?: string | null
  protocol: {
    name: string
    description: string | null
    total_weeks: number | null
    body_part: string | null
  } | null
  phases: Phase[]
  currentPhaseIdx: number
  linkedProgram: LinkedProgram
}

interface Props {
  protocols: PatientProtocol[]
  kod: string
  /** Protokół, w którym od razu rozwinąć prośbę o łatwiejszy etap (link z ekranu startowego). */
  openRequestId?: string | null
}

async function loadJourneyData(protocols: PatientProtocol[]) {
  let progressById = new Map<string, ProtocolProgress>()
  try {
    const progress = await loadProtocolProgress(protocols.map((p) => p.id))
    progressById = new Map(progress.map((p) => [p.patientProtocolId, p]))
  } catch { /* bez dat rzeczywistych pokazujemy sam plan */ }

  // Oczekujące prośby o łatwiejszy etap (po jednej na protokół)
  const pendingById = new Map<string, string>()
  try {
    const { data: owners } = await createServiceClient().from("patient_protocols").select("patient_id").in("id", protocols.map((p) => p.id))
    const reqs = await loadPendingEasierRequests([...new Set((owners ?? []).map((o) => o.patient_id as string))])
    for (const r of reqs) pendingById.set(r.patientProtocolId, r.createdAt)
  } catch { /* bez prośby pokazujemy sam formularz */ }
  return { progressById, pendingById }
}

/** Pełny widok drogi (strona „Moja rehabilitacja”). */
export async function ProtocolJourney({ protocols, kod, openRequestId = null }: Props) {
  if (protocols.length === 0) return null
  const { progressById, pendingById } = await loadJourneyData(protocols)

  return (
    <div className="space-y-4">
      {protocols.map((pp) => (
        <JourneyCard
          key={pp.id}
          pp={pp}
          progress={progressById.get(pp.id) ?? null}
          kod={kod}
          pendingSince={pendingById.get(pp.id) ?? null}
          openRequest={openRequestId === pp.id}
        />
      ))}
    </div>
  )
}

/**
 * Ekran startowy: krótka karta na protokół — gdzie jestem, co dalej, i dwa linki
 * (szczegóły fazy, „Za ciężko albo boli?”). Ćwiczenia są w kartach „Dziś” wyżej.
 */
export async function ProtocolSummary({ protocols, kod }: Props) {
  if (protocols.length === 0) return null
  const { progressById, pendingById } = await loadJourneyData(protocols)

  return (
    <div className="space-y-3">
      {protocols.map((pp) => {
        const { protocol, phases, status } = pp
        if (!protocol || phases.length === 0) return null
        const progress = progressById.get(pp.id) ?? null
        const total = phases.length
        const isCompleted = status === "completed"
        const idx = isCompleted ? total - 1 : pp.currentPhaseIdx
        const phase = idx >= 0 ? phases[idx] : null
        const next = !isCompleted && idx >= 0 && idx + 1 < total ? phases[idx + 1] : null
        const cur = progress?.current ?? null
        const today = progress?.today ?? new Date().toISOString().slice(0, 10)
        const startDate = pp.start_date.slice(0, 10)
        const notStarted = !isCompleted && daysBetween(today, startDate) > 0
        const plannedDays = (phase?.duration_weeks ?? 0) * 7
        const phaseFill = cur?.day && plannedDays ? Math.min(1, cur.day / plannedDays) : 0
        const nextForecast = progress?.next?.forecastStart ?? null
        const overdue = (cur?.overdueDays ?? 0) > 0
        const pending = pendingById.get(pp.id) ?? null
        const details = `/p/${kod}/rehabilitacja#pp-${pp.id}`

        return (
          <div key={pp.id} className="bg-[#171a2b] rounded-[18px] border border-white/[0.06] px-5 py-4 text-white">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="text-[15px] font-semibold leading-snug truncate">{pp.custom_name || protocol.name}</h3>
                {phase && (
                  <p className="text-xs text-[#888] mt-0.5 truncate">
                    {isCompleted ? "Wszystkie fazy ukończone" : notStarted ? `Start ${fmtDayLong(startDate)}` : phase.name}
                  </p>
                )}
              </div>
              {isCompleted ? (
                <span className="shrink-0 inline-flex items-center gap-1 text-[11px] font-semibold text-[#4ADE80] bg-[#4ADE80]/10 px-2.5 py-1 rounded-full">
                  <Sparkles size={12} /> Ukończony
                </span>
              ) : (
                <span className="shrink-0 text-[11px] font-semibold text-[#2d6ae0] bg-[#2d6ae0]/12 px-2.5 py-1 rounded-full">
                  Faza {idx + 1}/{total}
                </span>
              )}
            </div>

            <div className="flex gap-1 mt-3" aria-hidden>
              {phases.map((ph, i) => {
                const fill = isCompleted || i < idx ? 1 : i === idx ? (notStarted ? 0 : Math.max(0.06, phaseFill)) : 0
                return (
                  <div key={ph.id} className="h-1.5 rounded-full bg-white/10 overflow-hidden" style={{ flexGrow: ph.duration_weeks, flexBasis: 0 }}>
                    <div className={`h-full rounded-full ${isCompleted ? "bg-[#4ADE80]" : "bg-[#2d6ae0]"}`} style={{ width: `${Math.round(fill * 100)}%` }} />
                  </div>
                )
              })}
            </div>
            <div className="flex justify-between mt-1.5 text-[11px] text-[#888]">
              <span>{cur && !notStarted && !isCompleted ? `Tydzień ${cur.week} z ${phase?.duration_weeks} tej fazy` : ""}</span>
              {progress && progress.totalWeeks > 0 && !isCompleted && !notStarted && (
                <span>Tydzień {Math.min(progress.protocolWeek, progress.totalWeeks)} z {progress.totalWeeks}</span>
              )}
            </div>

            {next && (
              <p className="mt-2.5 text-xs text-[#888] truncate">
                <span className="text-white/80">Co dalej:</span> {next.name}
                {nextForecast && !overdue && daysBetween(today, nextForecast) > 0 ? ` · ok. ${fmtDayLong(nextForecast)}` : ""}
              </p>
            )}

            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px] font-medium">
              <Link href={details} prefetch={false} className="inline-flex items-center gap-0.5 text-[#5b8ff0] hover:text-white">
                Szczegóły i zasady fazy <ChevronRight size={14} />
              </Link>
              {!isCompleted && !notStarted && (
                pending ? (
                  <span className="text-amber-300/90 text-xs">Prośba o łatwiejszy etap wysłana</span>
                ) : (
                  <Link href={`/p/${kod}/rehabilitacja?prosba=${pp.id}#pp-${pp.id}`} prefetch={false} className="text-[#888] hover:text-white">
                    Za ciężko albo boli?
                  </Link>
                )
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}

function JourneyCard({ pp, progress, kod, pendingSince, openRequest }: { pp: PatientProtocol; progress: ProtocolProgress | null; kod: string; pendingSince: string | null; openRequest: boolean }) {
  const { protocol, phases, currentPhaseIdx, status } = pp
  if (!protocol || phases.length === 0) return null

  const total = phases.length
  const isCompleted = status === "completed"
  const idx = isCompleted ? total - 1 : currentPhaseIdx
  const phase = idx >= 0 ? phases[idx] : null
  const next = !isCompleted && idx >= 0 && idx + 1 < total ? phases[idx + 1] : null

  const cur = progress?.current ?? null
  const today = progress?.today ?? new Date().toISOString().slice(0, 10)
  const startDate = pp.start_date.slice(0, 10)
  const daysToStart = daysBetween(today, startDate)
  const notStarted = !isCompleted && daysToStart > 0

  const plannedDays = (phase?.duration_weeks ?? 0) * 7
  const day = cur?.day ?? null
  const phaseFill = day && plannedDays ? Math.min(1, day / plannedDays) : 0
  const programId = cur?.phase.programId ?? pp.linkedProgram?.id ?? null
  const nextForecast = progress?.next?.forecastStart ?? null
  const overdue = (cur?.overdueDays ?? 0) > 0

  const criteria = phase ? phaseCriteria(phase) : null

  return (
    <div id={`pp-${pp.id}`} className="scroll-mt-4 bg-[#171a2b] rounded-[18px] border border-white/[0.06] overflow-hidden text-white">
      <div className="px-5 pt-5 pb-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-[17px] font-semibold text-white leading-snug">{pp.custom_name || protocol.name}</h2>
            {protocol.body_part && <p className="text-xs text-[#888] mt-0.5">{protocol.body_part}</p>}
          </div>
          {isCompleted ? (
            <span className="shrink-0 inline-flex items-center gap-1 text-[11px] font-semibold text-[#4ADE80] bg-[#4ADE80]/10 px-2.5 py-1 rounded-full">
              <Sparkles size={12} /> Ukończony
            </span>
          ) : (
            <span className="shrink-0 text-[11px] font-semibold text-[#2d6ae0] bg-[#2d6ae0]/12 px-2.5 py-1 rounded-full">
              Faza {idx + 1}/{total}
            </span>
          )}
        </div>

        {/* Pasek drogi: segment na każdą fazę */}
        <div className="flex gap-1 mt-4" aria-hidden>
          {phases.map((ph, i) => {
            const fill = isCompleted || i < idx ? 1 : i === idx ? (notStarted ? 0 : Math.max(0.06, phaseFill)) : 0
            return (
              <div key={ph.id} className="h-1.5 rounded-full bg-white/10 overflow-hidden" style={{ flexGrow: ph.duration_weeks, flexBasis: 0 }}>
                <div className={`h-full rounded-full ${isCompleted ? "bg-[#4ADE80]" : "bg-[#2d6ae0]"}`} style={{ width: `${Math.round(fill * 100)}%` }} />
              </div>
            )
          })}
        </div>
        <div className="flex justify-between mt-1.5 text-[11px] text-[#888]">
          <span>
            {isCompleted
              ? "Wszystkie fazy ukończone"
              : notStarted
              ? `Start ${fmtDayLong(startDate)}`
              : cur
              ? `Tydzień ${cur.week} z ${phase?.duration_weeks} tej fazy`
              : `Faza ${idx + 1} z ${total}`}
          </span>
          {progress && progress.totalWeeks > 0 && !isCompleted && !notStarted && (
            <span>Tydzień {Math.min(progress.protocolWeek, progress.totalWeeks)} z {progress.totalWeeks}</span>
          )}
        </div>
      </div>

      {/* Teraz */}
      {isCompleted ? (
        <div className="mx-3 mb-3 rounded-[14px] bg-[#4ADE80]/10 px-4 py-4">
          <p className="text-sm font-semibold text-[#4ADE80]">Brawo — cała droga za Tobą!</p>
          <p className="text-xs text-[#888] mt-1 leading-relaxed">
            Utrzymuj nawyki z ostatniej fazy. Jeśli coś się zmieni, napisz do fizjoterapeuty.
          </p>
        </div>
      ) : phase ? (
        <div className="mx-3 mb-3 rounded-[14px] bg-[#141727] border border-white/[0.04] px-4 py-4">
          <p className="text-[11px] font-semibold text-[#2d6ae0] uppercase tracking-wider">
            {notStarted ? `Zaczynasz za ${days(daysToStart)}` : "Teraz"}
          </p>
          <h3 className="text-base font-semibold text-white mt-0.5 leading-snug">{phase.name}</h3>
          {day !== null && !notStarted && (
            <p className="text-xs text-[#888] mt-0.5">
              Dzień {day} z {plannedDays}
              {overdue ? " · pracujemy dalej, aż będziesz gotowy" : ""}
            </p>
          )}

          {phase.patient_intro && <ExpandableText text={phase.patient_intro} />}

          {programId && (
            <Link
              href={`/p/${kod}/program/${programId}`}
              prefetch={false}
              className="mt-3 flex items-center justify-between w-full h-12 px-4 rounded-[14px] bg-[#2d6ae0] hover:bg-[#2458bd] text-white text-sm font-semibold transition-colors"
            >
              <span className="inline-flex items-center gap-2">
                <Play size={14} className="fill-white" />
                Ćwiczenia tej fazy
              </span>
              <ChevronRight size={18} />
            </Link>
          )}
        </div>
      ) : null}

      {!isCompleted && !notStarted && phase && (
        <EasierPhaseRequest kod={kod} patientProtocolId={pp.id} firstPhase={idx === 0} pendingSince={pendingSince} defaultOpen={openRequest} />
      )}

      <div className="px-5 pb-2 divide-y divide-white/[0.06]">
        {/* Kiedy przejdę dalej */}
        {!isCompleted && criteria && criteria.criteria.length > 0 && (
          <details className="group py-3" open>
            <summary className="list-none cursor-pointer flex items-center justify-between">
              <span className="text-sm font-semibold text-white">{next ? "Kiedy przejdziesz dalej" : "Kiedy zakończysz"}</span>
              <ChevronDown size={16} className="text-[#888] transition-transform group-open:rotate-180" />
            </summary>
            <ul className="mt-2.5 space-y-2">
              {criteria.criteria.map((c, i) => (
                <li key={i} className="flex items-start gap-2.5 text-sm text-white/85 leading-snug">
                  <span className="mt-0.5 w-4 h-4 rounded-full border-2 border-white/20 shrink-0" aria-hidden />
                  {c.text}
                </li>
              ))}
            </ul>
            <p className="text-[11px] text-[#888] mt-2.5">O przejściu do kolejnej fazy decyduje Twój fizjoterapeuta.</p>
          </details>
        )}

        {/* Zasady fazy */}
        {!isCompleted && criteria?.rules && (
          <details className="group py-3">
            <summary className="list-none cursor-pointer flex items-center justify-between">
              <span className="text-sm font-semibold text-white">Zasady tej fazy</span>
              <ChevronDown size={16} className="text-[#888] transition-transform group-open:rotate-180" />
            </summary>
            <p className="mt-2 text-sm text-white/75 whitespace-pre-line leading-relaxed">{criteria.rules}</p>
          </details>
        )}

        {/* Co dalej */}
        {next && (
          <div className="py-3 flex items-center gap-3">
            <div className="w-9 h-9 rounded-[12px] bg-white/[0.05] flex items-center justify-center shrink-0">
              <Lock size={14} className="text-[#888]" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[11px] text-[#888] uppercase tracking-wider font-semibold">Co dalej</p>
              <p className="text-sm font-medium text-white truncate">{next.name}</p>
              <p className="text-xs text-[#888]">
                {weeks(next.duration_weeks)}
                {nextForecast && !overdue && daysBetween(today, nextForecast) > 0 ? ` · ok. ${fmtDayLong(nextForecast)}` : overdue ? " · po ocenie fizjoterapeuty" : ""}
              </p>
            </div>
          </div>
        )}
        {!isCompleted && !next && phase && (
          <div className="py-3 flex items-center gap-3">
            <div className="w-9 h-9 rounded-[12px] bg-white/[0.05] flex items-center justify-center shrink-0">
              <Flag size={14} className="text-[#888]" />
            </div>
            <p className="text-sm text-white/75">To ostatnia faza — meta jest blisko.</p>
          </div>
        )}

        {/* Cała droga */}
        <details className="group py-3">
          <summary className="list-none cursor-pointer flex items-center justify-between">
            <span className="text-sm font-semibold text-white">Cała droga · {total} {total === 1 ? "faza" : total < 5 ? "fazy" : "faz"}</span>
            <ChevronDown size={16} className="text-[#888] transition-transform group-open:rotate-180" />
          </summary>
          <ol className="mt-3">
            {phases.map((ph, i) => {
              const done = isCompleted || i < idx
              const current = !isCompleted && i === idx
              return (
                <li key={ph.id} className="flex gap-3">
                  <div className="flex flex-col items-center">
                    <span
                      className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-semibold shrink-0 ${
                        done ? "bg-[#4ADE80]/15 text-[#4ADE80]" : current ? "bg-[#2d6ae0] text-white" : "bg-white/[0.06] text-[#888]"
                      }`}
                    >
                      {done ? <Check size={12} strokeWidth={3} /> : i + 1}
                    </span>
                    {i < total - 1 && <span className={`w-0.5 flex-1 min-h-4 ${done ? "bg-[#4ADE80]/25" : "bg-white/[0.06]"}`} />}
                  </div>
                  <div className="pb-3 min-w-0">
                    <p className={`text-sm leading-snug ${current ? "font-semibold text-white" : done ? "text-white/60" : "text-[#888]"}`}>
                      {ph.name}
                    </p>
                    <p className="text-[11px] text-[#666] mt-0.5">
                      {weeks(ph.duration_weeks)}
                      {current ? " · jesteś tutaj" : done ? " · ukończona" : ""}
                    </p>
                  </div>
                </li>
              )
            })}
          </ol>
        </details>
      </div>
    </div>
  )
}

function ExpandableText({ text }: { text: string }) {
  const short = text.length <= 180
  if (short) return <p className="text-sm text-white/75 mt-2 leading-relaxed whitespace-pre-line">{text}</p>
  return (
    <details className="group mt-2">
      <summary className="list-none cursor-pointer">
        <p className="text-sm text-white/75 leading-relaxed line-clamp-3 group-open:hidden">{text}</p>
        <span className="text-xs font-medium text-[#2d6ae0] group-open:hidden">Czytaj więcej</span>
      </summary>
      <p className="text-sm text-white/75 leading-relaxed whitespace-pre-line">{text}</p>
    </details>
  )
}
