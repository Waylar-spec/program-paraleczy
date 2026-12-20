import { notFound } from "next/navigation"
import Link from "next/link"
import { Brain, ChevronRight, ClipboardList } from "lucide-react"
import { getPatientByCode, getPatientPrograms, getPatientProtocolsForPortal } from "@/lib/actions/patient-portal"
import { getPatientSurveysForPortal } from "@/lib/actions/surveys"
import { SurveyPopup } from "@/components/patient/SurveyPopup"
import { ProtocolJourney } from "@/components/patient/ProtocolJourney"
import {
  activeDaySet,
  activityCalendar,
  computeStreak,
  painSeries,
  painTrend,
  parseDbTimestamp,
  toDayKey,
  weeklyAdherence,
  type PlannedProgram,
} from "@/lib/analytics/patient-progress"
import { getProgressLogs } from "@/components/patient/home/get-progress-logs"
import { HomeHeader } from "@/components/patient/home/HomeHeader"
import { TodayCard, type TodayProgram } from "@/components/patient/home/TodayCard"
import { WeekCard } from "@/components/patient/home/WeekCard"
import { StreakCard } from "@/components/patient/home/StreakCard"
import { PainCard } from "@/components/patient/home/PainCard"
import { StatsStrip } from "@/components/patient/home/StatsStrip"
import { HOME, greeting, localHour, longDayLabel } from "@/components/patient/home/format"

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

  // Program podpięty pod fazę protokołu → podpis „Protokół · Faza" na liście „Dziś"
  const phaseByTemplate = new Map<string, string>()
  for (const pp of patientProtocols) {
    const protoName = pp.custom_name || (pp.protocol as { name?: string } | null)?.name || ""
    for (const ph of pp.phases as PortalPhase[]) {
      if (ph.template_id) phaseByTemplate.set(ph.template_id, [protoName, ph.name].filter(Boolean).join(" · "))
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
    const items = [...(p.patient_program_items ?? [])].sort((a, b) => a.order - b.order)
    const doneIds = doneTodayByProgram.get(p.id) ?? new Set<string>()
    return {
      id: p.id,
      name: p.name,
      subtitle: (p.template_id && phaseByTemplate.get(p.template_id)) || null,
      total: items.length,
      doneToday: items.filter((i) => doneIds.has(i.id)).length,
      thumbnails: items
        .map((i) => (Array.isArray(i.exercises) ? i.exercises[0] : i.exercises))
        .filter((e): e is NonNullable<typeof e> => !!e?.thumbnail_url)
        .slice(0, 6)
        .map((e) => ({ url: e.thumbnail_url as string, name: e.name as string })),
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
  const streak = computeStreak(activeDays, today)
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
  const surveysCard = allSurveys.length > 0 && (
    <SurveysCard kod={kod} pending={pendingSurveys.length} />
  )

  return (
    // Ciemne tło całego widoku daje PatientShell w layoucie; tu na wypadek renderu poza nim
    <div className="min-h-screen" style={{ background: HOME.bg }}>
      <div className="mx-auto max-w-2xl space-y-4 px-4 pb-8 pt-5 lg:max-w-6xl lg:px-8 lg:pt-8">
        <SurveyPopup pending={pendingSurveys} kod={kod} />

        <HomeHeader
          greeting={greeting(localHour(now))}
          firstName={capitalize(patient.first_name)}
          dateLabel={longDayLabel(today)}
          streak={streak.current}
          activeToday={streak.activeToday}
        />

        {hasPlan && (
          <StatsStrip
            streak={streak}
            adherence={adherence}
            trend={trend}
            doneToday={todayPrograms.reduce((s, p) => s + Math.min(p.doneToday, p.total), 0)}
            totalToday={todayPrograms.reduce((s, p) => s + p.total, 0)}
          />
        )}

        <div className="space-y-4 lg:grid lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start lg:gap-6 lg:space-y-0">
          {/* Lewa kolumna: co robić */}
          <div className="min-w-0 space-y-4">
            <div className="pt-3 lg:pt-0">
              <TodayCard kod={kod} programs={todayPrograms} />
            </div>

            {/* Ankiety do wypełnienia są pilne → zaraz pod planem dnia */}
            {pendingSurveys.length > 0 && surveysCard}

            {patientProtocols.length > 0 && (
              <section className="pt-4 lg:pt-2">
                <SectionTitle>Twoja droga rehabilitacji</SectionTitle>
                <ProtocolJourney protocols={patientProtocols} kod={kod} />
              </section>
            )}

            {completed.length > 0 && (
              <section className="pt-4 lg:pt-2">
                <SectionTitle>Zakończone</SectionTitle>
                <ul className="overflow-hidden rounded-[22px]" style={{ background: HOME.card }}>
                  {completed.map((program) => (
                    <li
                      key={program.id}
                      className="flex items-center justify-between gap-3 border-b border-white/[0.07] px-5 py-3.5 last:border-b-0"
                    >
                      <p className="truncate text-[14px]" style={{ color: HOME.text2 }}>
                        {program.name}
                      </p>
                      <span className="shrink-0 rounded-full px-2.5 py-1 text-[11px]" style={{ background: HOME.cardSoft, color: HOME.text3 }}>
                        Zakończony
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>

          {/* Prawa kolumna: statystyki */}
          <aside className="min-w-0 space-y-4 lg:sticky lg:top-6">
            {hasPlan && <WeekCard adherence={adherence} today={today} />}
            {(hasPlan || activeDays.size > 0) && <StreakCard streak={streak} weeks={calendar} />}
            {(hasPlan || pain.length > 0) && <PainCard series={pain} trend={trend} today={today} kod={kod} />}
            {pendingSurveys.length === 0 && surveysCard}
            <MethodCard />
          </aside>
        </div>
      </div>
    </div>
  )
}

/** Imię wpisane małą literą ("anna") wygląda w powitaniu jak błąd. */
function capitalize(name: string) {
  const t = (name ?? "").trim()
  return t ? t[0].toLocaleUpperCase("pl-PL") + t.slice(1) : t
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="mb-3 px-1 text-[17px] font-semibold tracking-[-0.02em] text-white">{children}</h2>
}

/** Kwestionariusze — popup łatwo zamknąć, więc stała karta na stronie. */
function SurveysCard({ kod, pending }: { kod: string; pending: number }) {
  return (
    <Link
      href={`/p/${kod}/kwestionariusze`}
      prefetch={false}
      className="flex items-center gap-3 rounded-[22px] p-4 transition-colors hover:bg-white/[0.04]"
      style={{
        background: pending > 0 ? "rgba(245,165,36,0.12)" : HOME.card,
        boxShadow: pending > 0 ? "inset 0 0 0 1px rgba(245,165,36,0.35)" : undefined,
      }}
    >
      <span
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
        style={{ background: pending > 0 ? "rgba(245,165,36,0.2)" : HOME.cardSoft }}
      >
        <ClipboardList size={18} color={pending > 0 ? "#F5A524" : HOME.text2} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-semibold text-white">
          {pending > 0 ? `Kwestionariusze do wypełnienia (${pending})` : "Kwestionariusze"}
        </span>
        <span className="mt-0.5 block text-[13px]" style={{ color: HOME.text2 }}>
          {pending > 0 ? "Fizjoterapeuta prosi o kilka odpowiedzi — zajmie to chwilę" : "Wszystko wypełnione — dziękujemy!"}
        </span>
      </span>
      <ChevronRight size={18} color={HOME.text3} className="shrink-0" />
    </Link>
  )
}

const METHOD_PDF =
  "https://xehgkblqiixwhnhjupuv.supabase.co/storage/v1/object/public/education/edukacja-v3/jak-pracuje.pdf"

/** Stała karta dla każdego pacjenta: jak działa P-DTR i po co są ćwiczenia (źródło: apps/web/edukacja/teksty.mjs). */
function MethodCard() {
  return (
    <a
      href={METHOD_PDF}
      target="_blank"
      rel="noopener noreferrer"
      className="flex items-center gap-3 rounded-[22px] p-4 transition-colors hover:bg-white/[0.04]"
      style={{ background: HOME.card }}
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full" style={{ background: "rgba(45,106,224,0.15)" }}>
        <Brain size={18} color={HOME.accent} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-semibold text-white">Jak pracuję — i dlaczego to działa</span>
        <span className="mt-0.5 block text-[13px]" style={{ color: HOME.text2 }}>
          Metoda P-DTR, układ nerwowy i po co są ćwiczenia · 3 min czytania
        </span>
      </span>
      <ChevronRight size={18} color={HOME.text3} className="shrink-0" />
    </a>
  )
}
