import { notFound } from "next/navigation"
import Link from "next/link"
import { getPatientByCode, getPatientPrograms, getPatientProtocolsForPortal } from "@/lib/actions/patient-portal"
import { getPatientSurveysForPortal } from "@/lib/actions/surveys"
import { InstallApp } from "@/components/app/InstallApp"
import { SurveyPopup } from "@/components/patient/SurveyPopup"
import { ProtocolSummary } from "@/components/patient/ProtocolJourney"
import {
  activeDaySet,
  activityCalendar,
  allowedGap,
  computeStreak,
  painSeries,
  painTrend,
  parseDbTimestamp,
  toDayKey,
  weeklyAdherence,
  type PlannedProgram,
} from "@/lib/analytics/patient-progress"
import { getProgressLogs } from "@/components/patient/home/get-progress-logs"
import { TodayCard, type TodayProgram } from "@/components/patient/home/TodayCard"
import { MaterialsCard } from "@/components/patient/home/MaterialsCard"
import { METHOD, materialsOf } from "@/components/patient/home/materials"
import { MonthCalendar, StatsLine } from "@/components/patient/home/ProgressSection"
import { StreakCard } from "@/components/patient/home/StreakCard"
import { WeekCard } from "@/components/patient/home/WeekCard"
import { PainCard } from "@/components/patient/home/PainCard"
import { photoExercise } from "@/components/patient/home/photo"
import { estimateMinutes, exOf, type ExerciseItem } from "@/components/patient/session/model"
import { greeting, localHour, longDayLabel, nameWithoutPhase } from "@/components/patient/home/format"

type PortalPhase = { name: string; template_id: string | null }

export default async function PatientDashboard({ params }: { params: Promise<{ kod: string }> }) {
  const { kod } = await params
  const patient = await getPatientByCode(kod)
  if (!patient) notFound()

  const [programs, allSurveys, patientProtocols, logs] = await Promise.all([
    getPatientPrograms(patient.id),
    getPatientSurveysForPortal(patient.id),
    getPatientProtocolsForPortal(patient.id),
    getProgressLogs(patient.id),
  ])

  const now = new Date()
  const today = toDayKey(now)

  // Program podpięty pod fazę protokołu → nazwa fazy pod nagłówkiem
  const phaseByTemplate = new Map<string, string>()
  for (const pp of patientProtocols) {
    for (const ph of pp.phases as PortalPhase[]) {
      if (ph.template_id) phaseByTemplate.set(ph.template_id, ph.name)
    }
  }

  const active = programs.filter((p) => p.status === "active")
  const completed = programs.filter(
    (p) => p.status !== "active" && !(p.template_id && phaseByTemplate.has(p.template_id)),
  )

  // Co zrobiono dziś (dzień w Polsce, nie w UTC)
  const doneTodayByProgram = new Map<string, Set<string>>()
  for (const l of logs) {
    if (!l.programItemId || toDayKey(parseDbTimestamp(l.loggedAt)) !== today) continue
    let set = doneTodayByProgram.get(l.programId)
    if (!set) doneTodayByProgram.set(l.programId, (set = new Set()))
    set.add(l.programItemId)
  }

  const todayPrograms: TodayProgram[] = active.map((p) => {
    const items = [...(p.patient_program_items ?? [])].sort((a, b) => a.order - b.order) as ExerciseItem[]
    const doneIds = doneTodayByProgram.get(p.id) ?? new Set<string>()
    const phase = (p.template_id && phaseByTemplate.get(p.template_id)) || null
    return {
      id: p.id,
      // Programy faz nazywają się „Protokół · Faza”, a fazę pokazujemy osobno pod spodem.
      name: nameWithoutPhase(p.name, phase),
      phase,
      // Opisy są długie, a lista ich nie pokazuje — nie wysyłamy ich do przeglądarki.
      items: items.map((i) => {
        const ex = exOf(i)
        return { ...i, notes: null, exercises: ex && { ...ex, description: null } }
      }),
      doneIds: items.filter((i) => doneIds.has(i.id)).map((i) => i.id),
      minutes: estimateMinutes(items),
      photo: photoExercise(p.name, items.map(exOf)),
    }
  })

  const planned: PlannedProgram[] = programs.map((p) => ({
    id: p.id,
    status: p.status,
    startDate: p.start_date,
    endDate: p.end_date,
    itemIds: (p.patient_program_items ?? []).map((i) => i.id),
    sessionsPerWeek: (p as { sessions_per_week?: number | null }).sessions_per_week ?? null,
  }))

  const activeDays = activeDaySet(logs)
  const streak = computeStreak(activeDays, today, allowedGap(planned))
  const calendar = activityCalendar(activeDays, today, 4)
  const adherence = weeklyAdherence(planned, logs, today)
  const pain = painSeries(logs, today, 28)
  const trend = painTrend(pain, today)

  // Do wypełnienia teraz — reguły dla wszystkich harmonogramów w lib/survey-due.ts
  const pendingSurveys = allSurveys
    .filter((s) => s.due)
    .map((s) => ({
      id: s.id,
      surveyName: s.surveys.name,
      programName: s.program_name,
      schedule: s.schedule,
    }))

  const hasPlan = active.length > 0 || patientProtocols.length > 0
  const surveys = allSurveys.length > 0 && <SurveysRow kod={kod} pending={pendingSurveys.length} />
  const day = longDayLabel(today)
  const hello = `${greeting(localHour(now))}, ${capitalize(patient.first_name)}. ${day[0].toLocaleUpperCase("pl-PL")}${day.slice(1)}.`

  return (
    // Na telefonie szare tło i białe karty, na komputerze białe tło i szary panel z boku.
    <div className="lg:min-h-screen lg:bg-white">
    <div className="mx-auto max-w-2xl px-5 pb-12 lg:max-w-6xl lg:px-10 lg:pt-10">
      <SurveyPopup pending={pendingSurveys} kod={kod} />

      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_372px] lg:items-start lg:gap-12">
        {/* Co robić */}
        <div className="min-w-0">
          <TodayCard kod={kod} programs={todayPrograms} hello={hello} streak={
            <>
              <StreakCard streak={streak} today={today} />
              <InstallApp app="pacjent" className="mt-4" />
            </>
          } />

          {/* Ankiety do wypełnienia są pilne → zaraz pod planem dnia */}
          {pendingSurveys.length > 0 && <div className="mt-8">{surveys}</div>}

          {/* Z programem podpowiedź jest wyżej, zaraz pod „Ćwicz teraz” */}
          {active.length === 0 && <InstallApp app="pacjent" className="mt-8" />}

          <Section title="Do poczytania">
            <div className="max-lg:rounded-[24px] max-lg:bg-white max-lg:px-5 lg:border-y lg:border-gray-200">
              <MaterialsCard materials={[...materialsOf(active), METHOD]} />
            </div>
          </Section>

          {patientProtocols.length > 0 && (
            <Section title="Twoja droga rehabilitacji">
              <div className={CARD}><ProtocolSummary protocols={patientProtocols} kod={kod} /></div>
            </Section>
          )}

          {completed.length > 0 && (
            <Section title="Zakończone programy">
              <ul className="space-y-2 text-[16px] text-gray-600">
                {completed.map((program) => <li key={program.id}>{program.name}</li>)}
              </ul>
            </Section>
          )}
        </div>

        {/* Jak idzie */}
        {(hasPlan || activeDays.size > 0) && (
          <aside className="mt-10 min-w-0 space-y-3 lg:space-y-9 lg:mt-0 lg:rounded-[28px] lg:bg-gray-50 lg:p-7">
            <div>
              <h2 className="text-[24px] font-semibold text-gray-900">Twoje postępy</h2>
              <StatsLine adherence={adherence} trend={trend} />
            </div>
            <div className={CARD}><WeekCard adherence={adherence} today={today} /></div>
            <div className={CARD}><PainCard series={pain} trend={trend} today={today} kod={kod} /></div>
            <div className={CARD}><MonthCalendar weeks={calendar} /></div>
            {pendingSurveys.length === 0 && surveys}
          </aside>
        )}
      </div>
    </div>
    </div>
  )
}

/** Na telefonie każda sekcja jest białą kartą. */
const CARD = "max-lg:rounded-[24px] max-lg:bg-white max-lg:p-5"

/** Imię wpisane małą literą ("anna") wygląda w powitaniu jak błąd. */
function capitalize(name: string) {
  const t = (name ?? "").trim()
  return t ? t[0].toLocaleUpperCase("pl-PL") + t.slice(1) : t
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-10 lg:mt-12">
      <h2 className="mb-4 text-[24px] font-semibold text-gray-900">{title}</h2>
      {children}
    </section>
  )
}

/** Kwestionariusze — popup łatwo zamknąć, więc stały wiersz na stronie. */
function SurveysRow({ kod, pending }: { kod: string; pending: number }) {
  const href = `/p/${kod}/kwestionariusze`
  if (pending === 0) {
    return (
      <Link href={href} prefetch={false} className="inline-block text-[16px] font-medium text-navy-600 underline-offset-4 hover:underline">
        Twoje kwestionariusze
      </Link>
    )
  }
  return (
    <Link href={href} prefetch={false} className="flex items-center gap-4 rounded-[20px] bg-navy-50 px-5 py-4 transition-colors hover:bg-navy-100">
      <span className="min-w-0 flex-1">
        <span className="block text-[16px] font-semibold text-gray-900">
          {pending === 1 ? "Kwestionariusz do wypełnienia" : `Kwestionariusze do wypełnienia: ${pending}`}
        </span>
        <span className="mt-0.5 block text-[15px] leading-[21px] text-gray-600">Fizjoterapeuta prosi o kilka odpowiedzi.</span>
      </span>
      <span className="shrink-0 text-[16px] font-semibold text-navy-600">Wypełnij</span>
    </Link>
  )
}
