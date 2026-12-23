/* eslint-disable @next/next/no-img-element -- wydruk: zwykłe obrazki ładują się od razu, zanim otworzy się okno druku */
import { ExerciseThumb } from "@/components/patient/session/ExerciseThumb"
import { isHeaderLine, sentenceCase } from "@/components/patient/session/DescriptionFormatter"
import { estimateMinutes, formatSeconds, plural, specialKind, specialSeconds, type ExerciseData } from "@/components/patient/session/model"
import { nameWithoutPhase } from "@/components/patient/home/format"
import { phaseSections, type PhaseSection } from "@/lib/analytics/phase-rules"
import type { PrintPhase } from "@/lib/print/phase"
import { QrCode } from "./QrCode"

type Exercise = Partial<ExerciseData> & {
  id: string
  name: string
  thumbnail_url: string | null
  body_part: string | null
  default_sets?: number | null
  default_reps?: number | null
  default_duration_seconds?: number | null
  step_images?: string[] | null
}

type Item = {
  id: string
  order: number
  sets: number | null
  reps: number | null
  duration_seconds: number | null
  rest_seconds: number | null
  notes: string | null
  exercises: Exercise | Exercise[] | null
}

type ContentItem = { id: string; name: string }

type Practitioner = {
  first_name: string
  last_name: string
  practice_name: string | null
  practice_address: string | null
  practice_city: string | null
} | null

interface Props {
  title: string
  /** Krótki opis, gdy zestaw nie należy do fazy protokołu. */
  intro?: string | null
  phase?: PrintPhase | null
  patientName?: string
  practitioner: Practitioner
  items: Item[]
  content?: ContentItem[]
  sessionsPerWeek?: number | null
  /** Dokąd prowadzi kod QR i co pod nim napisać. */
  qr?: { url: string; title: string; text: string } | null
  printedAt: string
}

const PHONE = "665 064 377"
const DAYS = ["Pn", "Wt", "Śr", "Cz", "Pt", "So", "Nd"]

const full = (ex: Exercise): ExerciseData => ({ video_url: null, description: null, ...ex })

/** „3 serie po 12 powtórzeń, każde trzymaj 5 s, przerwa 60 s” */
function dose(item: Item, ex: Exercise | null): string {
  if (ex) {
    const data = full(ex)
    const kind = specialKind(data)
    if (kind === "advice") return ""
    if (kind) return `${Math.max(1, Math.round(specialSeconds({ ...item, exercises: data }) / 60))} min`
  }
  const sets = item.sets ?? ex?.default_sets
  // Domyślne wartości tylko wtedy, gdy program nie podaje ani powtórzeń, ani czasu. Inaczej „3 × 30 s” z programu
  // dostawało na papierze jeszcze domyślne „10 powtórzeń”, których w aplikacji nie ma.
  const own = !!item.reps || !!item.duration_seconds
  const reps = own ? item.reps : ex?.default_reps
  const sec = own ? item.duration_seconds : ex?.default_duration_seconds
  const rest = item.rest_seconds ?? ex?.default_rest_seconds
  const repsText = reps ? `${reps} ${plural(reps, "powtórzenie", "powtórzenia", "powtórzeń")}` : null
  const one = repsText && sec && reps! > 1 ? `${repsText}, każde trzymaj ${formatSeconds(sec)}` : sec ? formatSeconds(sec) : repsText
  const parts = [
    sets && sets > 1 ? `${sets} ${plural(sets, "seria", "serie", "serii")}${one ? ` po ${one}` : ""}` : one,
    sets && sets > 1 && rest ? `przerwa ${formatSeconds(rest)}` : null,
  ]
  return parts.filter(Boolean).join(", ")
}

export function PrintPage({ title, intro, phase, patientName, practitioner, items, content, sessionsPerWeek, qr, printedAt }: Props) {
  // Nazwa fazy stoi w osobnej linii, więc nie powtarzamy jej w tytule („Tendinopatia Achillesa — Faza 1: …”).
  const heading = !phase ? title : title.startsWith(phase.protocolName) ? phase.protocolName : nameWithoutPhase(patientName ? title : phase.protocolName, phase.name)
  const lead = phase?.patient_intro || phase?.description || intro
  const goals = lines(phase?.goals)
  const sections = phaseSections(phase?.rules)
  const alarms = sections.filter((s) => s.kind === "alarm")
  const rules = sections.filter((s) => s.kind !== "alarm")
  const minutes = estimateMinutes(items.map((i) => {
    const ex = Array.isArray(i.exercises) ? i.exercises[0] : i.exercises
    return { ...i, exercises: ex ? full(ex) : null }
  }))
  const trimmed = !!qr && items.some((i) => {
    const text = (Array.isArray(i.exercises) ? i.exercises[0] : i.exercises)?.description
    return !!text && forPaper(text) !== text
  })
  const weeks = Math.min(6, Math.max(2, phase?.duration_weeks ?? 4))
  const name = practitioner ? `mgr ${practitioner.first_name} ${practitioner.last_name}` : null
  const address = [practitioner?.practice_address, practitioner?.practice_city].filter(Boolean).join(", ")

  return (
    <div className="min-h-screen bg-white">
      <article className="mx-auto max-w-[760px] px-5 pb-10 pt-20 text-[13.5px] leading-[1.35] text-gray-900 sm:px-8 print:max-w-none print:p-0 print:text-[9.5pt]">
        <header className="flex items-end justify-between border-b-2 border-navy-500 pb-1.5">
          <div className="flex items-center gap-2">
            <img src="/logo.png" alt="" className="h-6 w-6 object-contain" />
            <span className="font-brand text-[17px] font-semibold">{practitioner?.practice_name ?? "Para Leczy"}</span>
          </div>
          <span className="text-gray-600">{patientName ?? "Program ćwiczeń"}</span>
        </header>

        <div className="mt-3 flex items-start gap-5">
          <div className="min-w-0 flex-1">
            <h1 className="text-[23px] font-semibold leading-[1.1]">{heading}</h1>
            {phase ? <p className="mt-1 text-[14.5px] font-medium text-gray-700">{phase.name}</p> : null}
            <p className="mt-1 text-gray-600">
              {items.length} {plural(items.length, "ćwiczenie", "ćwiczenia", "ćwiczeń")}, około {minutes} min,{" "}
              {sessionsPerWeek && sessionsPerWeek < 7 ? `${sessionsPerWeek} razy w tygodniu` : "codziennie"}
              {phase?.duration_weeks ? `, przez ${phase.duration_weeks} ${plural(phase.duration_weeks, "tydzień", "tygodnie", "tygodni")}` : ""}
            </p>
            {lead ? <p className="mt-2 whitespace-pre-line text-gray-700">{lead}</p> : null}
          </div>
          {qr ? (
            <div className="w-[104px] shrink-0">
              <QrCode value={qr.url} className="block h-[92px] w-[92px]" />
              <p className="mt-1.5 font-semibold leading-[1.25]">{qr.title}</p>
              <p className="text-[11.5px] leading-[1.3] text-gray-600">{qr.text}</p>
            </div>
          ) : null}
        </div>

        {goals.length > 0 ? (
          <section className="mt-3 break-inside-avoid rounded-xl bg-navy-50 px-3.5 py-2">
            <h2 className="text-[14px] font-semibold text-navy-600">Cele</h2>
            <ul className="grid grid-cols-2 gap-x-6">
              {goals.map((g, i) => <Dot key={i}>{g}</Dot>)}
            </ul>
          </section>
        ) : null}

        <Heading>Ćwiczenia</Heading>
        <ol className="divide-y divide-gray-200">
          {items.map((item, i) => <ExerciseBlock key={item.id} item={item} n={i + 1} short={!!qr} />)}
        </ol>
        {trimmed ? <p className="mt-1 text-gray-600">Oddech, najczęstsze błędy oraz łatwiejsze i trudniejsze wersje znajdziesz na telefonie, pod kodem z pierwszej strony.</p> : null}

        <section className="inline-block w-full break-inside-avoid align-top">
          <Heading>Ile bólu przy ćwiczeniach jest w porządku?</Heading>
          <div className="grid grid-cols-3 gap-2">
            <Light tone="bg-[#e3f9e5]" title="0–2 na 10: bezpiecznie">Ćwicz dalej, możesz stopniowo dokładać.</Light>
            <Light tone="bg-[#fff3c4]" title="3–5 na 10: akceptowalne">W porządku, jeśli do następnego ranka wraca do normy.</Light>
            <Light tone="bg-[#ffe3e3]" title="Powyżej 5: za dużo">Zmniejsz zakres, powtórzenia lub opór i daj mi znać.</Light>
          </div>
          {rules.length > 0 ? <p className="mt-1 text-gray-600">Jeśli zasady poniżej podają inną granicę bólu, trzymaj się zasad.</p> : null}
        </section>

        {/* Krótkie listy zasad stoją obok siebie, żeby nie zostawiać pustej prawej połowy kartki. */}
        <div className={rules.length > 1 ? "grid grid-cols-2 gap-x-6" : ""}>
          {rules.map((s, i) => <RuleSection key={i} section={s} />)}
        </div>

        <section className="mt-3 break-inside-avoid rounded-xl border-[1.5px] border-[#e12d39] px-3.5 py-2">
          <h2 className="text-[14px] font-semibold text-[#c81d25]">Kiedy przerwać i od razu zgłosić się po pomoc</h2>
          <ul className="mt-1">
            {alarms.flatMap((s) => s.items).map((t, i) => <Dot key={i}>{t}</Dot>)}
            <Dot>nowe drętwienie, osłabienie ręki lub nogi albo problem z kontrolą pęcherza lub jelit</Dot>
            <Dot>gorący, zaczerwieniony staw, gorączka albo bolesny obrzęk łydki</Dot>
            <Dot>ból w klatce piersiowej, duszność lub omdlenie — dzwoń pod 112</Dot>
          </ul>
        </section>

        <section className="inline-block w-full break-inside-avoid align-top">
          <Heading>Odhaczaj treningi</Heading>
          <p className="text-gray-600">Po treningu wpisz w kratkę ból od 0 do 10. Na wizycie zobaczymy, czy idzie w dobrą stronę.</p>
          <table className="mt-1 w-full table-fixed border-collapse">
            <thead>
              <tr>
                <th className="w-[19%]" />
                {DAYS.map((d) => <th key={d} className="pb-0.5 font-medium text-gray-600">{d}</th>)}
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: weeks }, (_, w) => (
                <tr key={w}>
                  <th className="text-left font-medium">Tydzień {w + 1}</th>
                  {DAYS.map((d) => <td key={d} className="h-6 border border-gray-300" />)}
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        {content && content.length > 0 ? (
          <p className="mt-2 break-inside-avoid">
            <b className="font-semibold">Do poczytania{qr ? " w telefonie" : ""}:</b> {content.map((c) => c.name).join("; ")}
          </p>
        ) : null}

        <footer className="mt-3 flex break-inside-avoid items-end justify-between gap-6 border-t border-gray-200 pt-2 text-[11px] leading-[1.4] text-gray-600">
          <p>
            <b className="font-semibold text-gray-900">{practitioner?.practice_name ?? "Para Leczy"}</b>{name ? `, ${name}` : ""}<br />
            {[address, `tel. ${PHONE}`, "paraleczy.pl"].filter(Boolean).join(", ")}
          </p>
          <p className="shrink-0">Wydrukowano {printedAt}</p>
        </footer>
      </article>

      <style>{`
        @media print {
          @page { size: A4; margin: 10mm 12mm; }
          body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        }
        /* iPhone i iPad drukują strony ok. 1,2 raza większe niż komputer, więc kartek robiło się więcej. */
        @supports (-webkit-touch-callout: none) {
          @media print { article { zoom: 0.86; } }
        }
      `}</style>
    </div>
  )
}

function ExerciseBlock({ item, n, short }: { item: Item; n: number; short: boolean }) {
  const ex = Array.isArray(item.exercises) ? item.exercises[0] ?? null : item.exercises
  const params = dose(item, ex)
  const steps = (ex?.step_images ?? []).filter(Boolean)
  const text = ex?.description ? lines(short ? forPaper(ex.description) : ex.description, true) : []
  const firstStep = text.findIndex((l) => STEP.test(l))
  const [lead, rest] = firstStep < 0 ? [text, []] : [text.slice(0, firstStep), text.slice(firstStep)]
  return (
    <li className="break-inside-avoid py-1.5">
      <div className="flex gap-3.5">
        {steps.length > 0 ? (
          <div className="grid w-[120px] shrink-0 grid-cols-2 gap-1 self-start">
            {steps.map((url, i) => <img key={i} src={url} alt="" className="aspect-square w-full rounded-md object-cover" />)}
          </div>
        ) : (
          <div className="h-[76px] w-[120px] shrink-0 overflow-hidden rounded-lg bg-gray-100">
            <ExerciseThumb ex={ex ? full(ex) : null} iconSize={24} eager />
          </div>
        )}
        <div className="min-w-0 flex-1">
          <h3 className="text-[14.5px] font-semibold leading-[1.25]">{n}. {ex?.name ?? "Ćwiczenie"}</h3>
          {params ? <p className="font-semibold text-navy-600">{params}</p> : null}
          {item.notes ? <p className="mt-1 whitespace-pre-line rounded-md bg-navy-50 px-2 py-1"><b className="font-semibold">Wskazówka:</b> {item.notes}</p> : null}
          {lead.length > 0 ? <Description lines={lead} className="mt-1" /> : null}
        </div>
      </div>
      {/* Kroki pod zdjęciem, w dwóch kolumnach na całą szerokość kartki. */}
      {rest.length > 0 ? <Description lines={rest} className="mt-1 columns-2 gap-x-5" /> : null}
    </li>
  )
}

const STEP = /^\d+[.)]\s/
const LABEL = /^(oddech|co czujesz|najczęstsze błędy|łatwiej|trudniej|wskazówka|uwaga|ważne)\b/i

/** Długi opis z krokami skraca do wstępu, kroków i ostrzeżeń — reszta jest pod kodem QR. Zwykłe opisy zostają w całości. */
function forPaper(text: string): string {
  const all = lines(text, true)
  if (all.filter((l) => STEP.test(l)).length < 2) return text
  let keep = true
  return all.filter((l) => {
    const label = l.match(LABEL)?.[1].toLowerCase()
    if (label) keep = ["wskazówka", "uwaga", "ważne"].includes(label)
    else if (STEP.test(l)) keep = true
    return keep
  }).join("\n")
}

function Description({ lines, className }: { lines: string[]; className: string }) {
  return (
    <div className={`text-gray-700 ${className}`}>
      {lines.map((l, i) => {
        if (isHeaderLine(l)) return <p key={i} className="mt-1 break-after-avoid font-semibold text-gray-900">{sentenceCase(l.replace(/:$/, ""))}</p>
        const warning = l.match(/^(uwaga|ważne)\b:?/i)?.[0]
        return <p key={i} className="break-inside-avoid">{warning ? <><b className="font-semibold text-gray-900">{warning}</b>{l.slice(warning.length)}</> : l}</p>
      })}
    </div>
  )
}

function RuleSection({ section }: { section: PhaseSection }) {
  return (
    <section className="break-inside-avoid">
      <Heading>{section.title ?? "Zasady"}</Heading>
      <ul>{section.items.map((t, i) => <Dot key={i}>{t}</Dot>)}</ul>
      {section.kind === "criteria" ? <p className="mt-1 text-gray-600">O przejściu dalej decydujemy razem, po rozmowie lub na wizycie.</p> : null}
    </section>
  )
}

function Heading({ children }: { children: React.ReactNode }) {
  return <h2 className="mb-1 mt-3 break-after-avoid border-l-[3px] border-navy-500 pl-2 text-[15px] font-semibold leading-[1.25]">{children}</h2>
}

function Dot({ children }: { children: React.ReactNode }) {
  return (
    <li className="flex break-inside-avoid gap-2 py-px">
      <span className="mt-[0.55em] h-[5px] w-[5px] shrink-0 rounded-full bg-gray-900" />
      <span>{children}</span>
    </li>
  )
}

function Light({ tone, title, children }: { tone: string; title: string; children: React.ReactNode }) {
  return <div className={`rounded-lg px-2.5 py-1.5 leading-[1.3] ${tone}`}><b className="block font-semibold">{title}</b>{children}</div>
}

const lines = (text: string | null | undefined, keepBullets = false) =>
  (text ?? "").split("\n").map((l) => (keepBullets ? l : l.replace(/^[\s•\-–]+/, "")).trim()).filter(Boolean)
