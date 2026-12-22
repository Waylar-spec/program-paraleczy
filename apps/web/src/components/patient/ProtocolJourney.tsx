import Link from "next/link"
import { Check, ChevronDown } from "lucide-react"
import { loadProtocolProgress, phaseCriteria, type ProtocolProgress } from "@/lib/analytics/protocol-progress"
import { days, daysBetween, fmtDayLong, weeks } from "@/components/protocols/progress-format"
import { createServiceClient } from "@/lib/supabase/service"
import { loadPendingEasierRequests } from "@/lib/phase-requests"
import { CARD, LIST_CARD } from "@/components/patient/card"
import { EasierPhaseRequest } from "@/components/patient/EasierPhaseRequest"

// Widok pacjenta: gdzie jestem w rehabilitacji (faza N z M, tydzień X), co robię teraz,
// kiedy przejdę dalej i co mnie czeka. Komponent serwerowy — rozwijane sekcje to <details>.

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
    <div className="space-y-12">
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
    <div className="space-y-9">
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

        const when = isCompleted
          ? "Wszystkie fazy ukończone."
          : notStarted
          ? `Zaczynasz ${fmtDayLong(startDate)}.`
          : cur && phase
          ? `Tydzień ${cur.week} z ${phase.duration_weeks} tej fazy.`
          : ""
        const nextLine = next
          ? `Potem faza ${idx + 2}: ${stripPhase(next.name)}${nextForecast && !overdue && daysBetween(today, nextForecast) > 0 ? `, około ${fmtDayLong(nextForecast)}` : ""}.`
          : ""

        return (
          <div key={pp.id}>
            <h3 className="text-[17px] font-semibold leading-snug text-gray-900">{pp.custom_name || protocol.name}</h3>
            <PhaseBar phases={phases} idx={idx} isCompleted={isCompleted} notStarted={notStarted} fill={phaseFill} />
            {phase && !isCompleted ? (
              <p className="mt-3 text-[16px] font-medium leading-[23px] text-gray-900">
                Faza {idx + 1} z {total}: {stripPhase(phase.name)}
              </p>
            ) : null}
            <p className="mt-1 text-[16px] leading-[23px] text-gray-600">{[when, nextLine].filter(Boolean).join(" ")}</p>
            <div className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-[16px] font-medium">
              <Link href={details} prefetch={false} className="text-navy-600 underline-offset-4 hover:underline">
                Zasady i cele fazy
              </Link>
              {!isCompleted && !notStarted &&
                (pending ? (
                  <span className="font-normal text-amber-800">Prośba o łatwiejszy etap wysłana</span>
                ) : (
                  <Link href={`/p/${kod}/rehabilitacja?prosba=${pp.id}#pp-${pp.id}`} prefetch={false} className="text-navy-600 underline-offset-4 hover:underline">
                    Za ciężko albo boli?
                  </Link>
                ))}
            </div>
          </div>
        )
      })}
    </div>
  )
}

/** „Faza 2: Wzmacnianie” → „Wzmacnianie”, bo numer pokazujemy osobno. */
const stripPhase = (name: string) => name.replace(/^faza\s+\d+\s*[:.–—-]\s*/i, "")

/** Pasek drogi: odcinek na każdą fazę, długość według liczby tygodni. */
function PhaseBar({ phases, idx, isCompleted, notStarted, fill }: { phases: Phase[]; idx: number; isCompleted: boolean; notStarted: boolean; fill: number }) {
  return (
    <div className="mt-3 flex gap-1" aria-hidden>
      {phases.map((ph, i) => {
        const w = isCompleted || i < idx ? 1 : i === idx ? (notStarted ? 0 : Math.max(0.06, fill)) : 0
        return (
          <div key={ph.id} className="h-2 overflow-hidden rounded-full bg-gray-200" style={{ flexGrow: ph.duration_weeks, flexBasis: 0 }}>
            <div className="h-full rounded-full bg-navy-500" style={{ width: `${Math.round(w * 100)}%` }} />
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
    <article id={`pp-${pp.id}`} className="scroll-mt-6 space-y-3">
      <div className={CARD}>
      <h2 className="text-[24px] font-semibold leading-[1.15] text-gray-900">{pp.custom_name || protocol.name}</h2>
      <PhaseBar phases={phases} idx={idx} isCompleted={isCompleted} notStarted={notStarted} fill={phaseFill} />
      <p className="mt-2 text-[15px] text-gray-600">
        {isCompleted
          ? "Wszystkie fazy ukończone"
          : notStarted
          ? `Start ${fmtDayLong(startDate)}`
          : progress && progress.totalWeeks > 0
          ? `Tydzień ${Math.min(progress.protocolWeek, progress.totalWeeks)} z ${progress.totalWeeks}`
          : null}
      </p>

      {/* Teraz */}
      {isCompleted ? (
        <div className="mt-6 rounded-[20px] bg-emerald-50 px-5 py-4">
          <p className="text-[17px] font-semibold text-emerald-800">Brawo, cała droga za Tobą!</p>
          <p className="mt-1 text-[16px] leading-[23px] text-gray-700">
            Utrzymuj nawyki z ostatniej fazy. Jeśli coś się zmieni, napisz do fizjoterapeuty.
          </p>
        </div>
      ) : phase ? (
        <div className="mt-7">
          <p className="text-[16px] text-gray-600">
            {notStarted ? `Zaczynasz za ${days(daysToStart)}` : `Teraz faza ${idx + 1} z ${total}`}
            {day !== null && !notStarted ? `, dzień ${day} z ${plannedDays}` : ""}
          </p>
          <h3 className="mt-1 text-[22px] font-semibold leading-[1.2] text-gray-900">{stripPhase(phase.name)}</h3>
          {overdue && !notStarted ? <p className="mt-1 text-[16px] text-gray-600">Pracujemy dalej, aż będziesz gotowy.</p> : null}
          {phase.patient_intro && <ExpandableText text={phase.patient_intro} />}
          {programId && (
            <Link
              href={`/p/${kod}/program/${programId}`}
              prefetch={false}
              className="mt-5 flex h-14 items-center justify-center rounded-full bg-navy-500 text-[17px] font-semibold text-white transition-colors hover:bg-navy-600 sm:max-w-sm"
            >
              Ćwiczenia tej fazy
            </Link>
          )}
        </div>
      ) : null}

      {!isCompleted && !notStarted && phase && (
        <EasierPhaseRequest kod={kod} patientProtocolId={pp.id} firstPhase={idx === 0} pendingSince={pendingSince} defaultOpen={openRequest} className="mt-6" />
      )}
      </div>

      <div className={LIST_CARD}>
        {/* Kiedy przejdę dalej */}
        {!isCompleted && criteria && criteria.criteria.length > 0 && (
          <Fold title={next ? "Kiedy przejdziesz dalej" : "Kiedy zakończysz"} open>
            <ul className="space-y-2.5">
              {criteria.criteria.map((c, i) => (
                <li key={i} className="flex items-start gap-3 text-[16px] leading-[24px] text-gray-700">
                  <span className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-navy-500" aria-hidden />
                  {c.text}
                </li>
              ))}
            </ul>
            <p className="mt-3 text-[15px] text-gray-600">O przejściu do kolejnej fazy decyduje Twój fizjoterapeuta.</p>
          </Fold>
        )}

        {/* Zasady fazy */}
        {!isCompleted && criteria?.rules && (
          <Fold title="Zasady tej fazy">
            <p className="whitespace-pre-line text-[16px] leading-[25px] text-gray-700">{criteria.rules}</p>
          </Fold>
        )}

        {/* Co dalej */}
        {next && (
          <div className="py-4">
            <p className="text-[17px] font-medium text-gray-900">Co dalej</p>
            <p className="mt-1 text-[16px] leading-[23px] text-gray-700">
              {stripPhase(next.name)}, {weeks(next.duration_weeks)}
              {nextForecast && !overdue && daysBetween(today, nextForecast) > 0 ? `, około ${fmtDayLong(nextForecast)}` : overdue ? ", po ocenie fizjoterapeuty" : ""}
            </p>
          </div>
        )}
        {!isCompleted && !next && phase && <p className="py-4 text-[16px] text-gray-700">To ostatnia faza, meta jest blisko.</p>}

        {/* Cała droga */}
        <Fold title={`Cała droga, ${total} ${total === 1 ? "faza" : total < 5 ? "fazy" : "faz"}`}>
          <ol>
            {phases.map((ph, i) => {
              const done = isCompleted || i < idx
              const current = !isCompleted && i === idx
              return (
                <li key={ph.id} className="flex gap-4">
                  <div className="flex flex-col items-center">
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[14px] font-semibold ${
                        done ? "bg-navy-50 text-navy-600" : current ? "bg-navy-500 text-white" : "bg-gray-100 text-gray-600"
                      }`}
                    >
                      {done ? <Check size={14} strokeWidth={3} /> : i + 1}
                    </span>
                    {i < total - 1 && <span className={`min-h-4 w-0.5 flex-1 ${done ? "bg-navy-200" : "bg-gray-200"}`} />}
                  </div>
                  <div className="min-w-0 pb-4">
                    <p className={`text-[16px] leading-[24px] ${current ? "font-semibold text-gray-900" : "text-gray-700"}`}>{stripPhase(ph.name)}</p>
                    <p className="text-[15px] text-gray-600">
                      {weeks(ph.duration_weeks)}
                      {current ? ", jesteś tutaj" : done ? ", ukończona" : ""}
                    </p>
                  </div>
                </li>
              )
            })}
          </ol>
        </Fold>
      </div>
    </article>
  )
}

function Fold({ title, open, children }: { title: string; open?: boolean; children: React.ReactNode }) {
  return (
    <details className="group py-4" open={open}>
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 [&::-webkit-details-marker]:hidden">
        <span className="text-[17px] font-medium text-gray-900">{title}</span>
        <ChevronDown size={18} className="shrink-0 text-gray-500 transition-transform group-open:rotate-180" />
      </summary>
      <div className="mt-3">{children}</div>
    </details>
  )
}

function ExpandableText({ text }: { text: string }) {
  const short = text.length <= 180
  if (short) return <p className="text-[16px] text-gray-700 mt-2 leading-[25px] whitespace-pre-line">{text}</p>
  return (
    <details className="group mt-2">
      <summary className="list-none cursor-pointer">
        <p className="text-[16px] text-gray-700 leading-[25px] line-clamp-3 group-open:hidden">{text}</p>
        <span className="text-[16px] font-medium text-navy-600 group-open:hidden">Czytaj więcej</span>
      </summary>
      <p className="text-[16px] text-gray-700 leading-[25px] whitespace-pre-line">{text}</p>
    </details>
  )
}
