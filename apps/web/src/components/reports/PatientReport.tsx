import type { PatientReport as Report } from "@/lib/analytics/reports"
import { datePl } from "@/lib/analytics/reports-shared"
import { PainTrendChart } from "@/components/reports/PainTrendChart"
import { ClinicianNotesField } from "@/components/reports/ClinicianNotesField"

const ACCENT = "#e05c2a"

function dayPl(day: string) {
  const [y, m, d] = day.split("-")
  return `${d}.${m}.${y}`
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-6">
      <h2 className="text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-2 pb-1 border-b border-gray-200 break-after-avoid">
        {title}
      </h2>
      {children}
    </section>
  )
}

function Tile({ label, value, hint }: { label: string; value: React.ReactNode; hint?: string }) {
  return (
    <div className="rounded-lg border border-gray-200 px-3 py-2.5 break-inside-avoid">
      <p className="text-[10px] uppercase tracking-wide text-gray-400">{label}</p>
      <p className="text-[18px] font-semibold text-gray-900 leading-tight mt-0.5">{value}</p>
      {hint && <p className="text-[10px] text-gray-500 mt-0.5">{hint}</p>}
    </div>
  )
}

function Pct({ value }: { value: number | null }) {
  if (value === null) return <span className="text-gray-400">—</span>
  const cls = value < 30 ? "text-red-600" : value < 60 ? "text-amber-600" : "text-emerald-700"
  return <span className={`font-semibold ${cls}`}>{value}%</span>
}

const num = (n: number) => n.toLocaleString("pl-PL")

export function PatientReport({ report }: { report: Report }) {
  const { patient, practitioner, period, summary } = report
  const fullName = `${patient.firstName} ${patient.lastName}`
  const practName = practitioner ? `mgr ${practitioner.first_name} ${practitioner.last_name}` : "Para Leczy"
  const practAddress = practitioner?.practice_city
    ? [practitioner.practice_address, `${practitioner.practice_postal_code ?? ""} ${practitioner.practice_city}`.trim()]
        .filter(Boolean)
        .join(", ")
    : null
  const gender = patient.gender === "male" ? "Mężczyzna" : patient.gender === "female" ? "Kobieta" : "—"
  const periodLabel = `${dayPl(period.from)} – ${dayPl(period.to)} (${period.dayCount} ${period.dayCount === 1 ? "dzień" : "dni"})`

  const painChange =
    summary.painFirstWeek !== null && summary.painLastWeek !== null && period.dayCount >= 14
      ? `${num(summary.painFirstWeek)} → ${num(summary.painLastWeek)}`
      : summary.avgPain !== null
        ? num(summary.avgPain)
        : "—"
  const painHint =
    summary.painFirstWeek !== null && summary.painLastWeek !== null && period.dayCount >= 14
      ? "pierwszy → ostatni tydzień (0–10)"
      : summary.painRatings
        ? `średnio, ${summary.painRatings} ocen (0–10)`
        : "brak ocen"

  return (
    <div className="bg-white min-h-screen">
      <div className="max-w-[800px] mx-auto px-10 py-8 font-sans text-gray-900">
        {/* ── Nagłówek ─────────────────────────────────────────────────────── */}
        <div className="flex items-start justify-between mb-1">
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.png" alt="Para Leczy" className="w-9 h-9 rounded-lg object-cover" />
            <div>
              <p className="font-bold text-[13px] text-gray-900 leading-tight">{practitioner?.practice_name ?? "Para Leczy"}</p>
              <p className="text-[11px] text-gray-500 leading-tight">{practName}</p>
              {practAddress && <p className="text-[11px] text-gray-400 leading-tight">{practAddress}</p>}
            </div>
          </div>
          <div className="text-right">
            <p className="text-[11px] text-gray-400">Pacjent</p>
            <p className="text-[13px] font-semibold text-gray-800">{fullName}</p>
          </div>
        </div>

        <div className="border-t-2 mt-3 pt-2" style={{ borderColor: ACCENT }}>
          <p className="text-[15px] font-bold tracking-wide uppercase" style={{ color: ACCENT }}>
            Raport postępów
          </p>
          <p className="text-[11px] text-gray-500 mt-0.5">Okres: {periodLabel}</p>
        </div>

        {/* ── Dane pacjenta ────────────────────────────────────────────────── */}
        <div className="grid grid-cols-5 gap-3 mt-4 text-[11px]">
          <div>
            <p className="text-gray-400">Imię i nazwisko</p>
            <p className="font-medium text-gray-800">{fullName}</p>
          </div>
          <div>
            <p className="text-gray-400">Rok urodzenia</p>
            <p className="font-medium text-gray-800">{patient.birthYear ?? "—"}</p>
          </div>
          <div>
            <p className="text-gray-400">Płeć</p>
            <p className="font-medium text-gray-800">{gender}</p>
          </div>
          <div>
            <p className="text-gray-400">Pod opieką od</p>
            <p className="font-medium text-gray-800">{datePl(patient.createdAt)}</p>
          </div>
          <div>
            <p className="text-gray-400">Ostatnio w aplikacji</p>
            <p className="font-medium text-gray-800">{patient.lastSeenAt ? datePl(patient.lastSeenAt) : "—"}</p>
          </div>
        </div>

        {/* ── Podsumowanie ─────────────────────────────────────────────────── */}
        <div className="grid grid-cols-4 gap-3 mt-5">
          <Tile
            label="Zaangażowanie"
            value={<Pct value={summary.adherencePct} />}
            hint={summary.expected ? `${String(summary.done).replace(".", ",")} z ${String(summary.expected).replace(".", ",")} dni treningowych` : "brak zaplanowanych ćwiczeń"}
          />
          <Tile label="Dni z ćwiczeniami" value={`${summary.activeDays} / ${period.dayCount}`} hint="w okresie raportu" />
          <Tile label="Ból" value={painChange} hint={painHint} />
          <Tile
            label="Ostatnia aktywność"
            value={summary.lastActivityAt ? datePl(summary.lastActivityAt) : "—"}
            hint={`${summary.surveysCompleted} wypełnionych kwestionariuszy`}
          />
        </div>

        {/* ── Protokoły ────────────────────────────────────────────────────── */}
        {report.protocols.length > 0 && (
          <Section title="Protokoły rehabilitacyjne">
            <div className="space-y-3">
              {report.protocols.map((p) => (
                <div key={p.id} className="break-inside-avoid">
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="text-[13px] font-semibold text-gray-900">{p.name}</p>
                    <p className="text-[11px] text-gray-500 shrink-0">
                      {p.statusLabel} · od {datePl(p.startDate)} · tydzień {p.weekNumber}
                      {p.totalWeeks
                        ? p.weekNumber <= p.totalWeeks
                          ? ` z ${p.totalWeeks}`
                          : ` (plan: ${p.totalWeeks} tyg.)`
                        : ""}
                    </p>
                  </div>
                  {p.phases.length > 0 && (
                    <ol className="flex flex-wrap gap-1.5 mt-1.5">
                      {p.phases.map((ph, i) => (
                        <li
                          key={i}
                          className={`text-[10px] px-2 py-0.5 rounded border ${
                            ph.state === "current"
                              ? "border-[#e05c2a] text-[#e05c2a] font-semibold"
                              : ph.state === "done"
                                ? "border-gray-200 text-gray-400 line-through"
                                : "border-gray-200 text-gray-600"
                          }`}
                        >
                          {i + 1}. {ph.name} ({ph.durationWeeks} tyg.)
                        </li>
                      ))}
                    </ol>
                  )}
                  {p.notes && (
                    <p className="text-[11px] text-gray-600 italic mt-1.5 border-l-2 pl-2" style={{ borderColor: ACCENT }}>
                      {p.notes}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </Section>
        )}

        {/* ── Programy i ćwiczenia ─────────────────────────────────────────── */}
        <Section title="Programy ćwiczeń i wykonanie">
          {report.programs.length === 0 ? (
            <p className="text-[12px] text-gray-400">Brak programów w tym okresie.</p>
          ) : (
            <div className="space-y-5">
              {report.programs.map((p) => (
                <div key={p.id}>
                  <div className="flex items-baseline justify-between gap-3 mb-1 break-after-avoid">
                    <p className="text-[13px] font-semibold text-gray-900">{p.name}</p>
                    <p className="text-[11px] text-gray-500 shrink-0">
                      {p.statusLabel} · {datePl(p.startDate)} – {p.endDate ? datePl(p.endDate) : "bez daty końca"} · zaangażowanie{" "}
                      <Pct value={p.adherencePct} />
                    </p>
                  </div>
                  {p.exercises.length === 0 ? (
                    <p className="text-[11px] text-gray-400">Program bez ćwiczeń.</p>
                  ) : (
                    <table className="w-full text-[11px] border-collapse">
                      <thead>
                        <tr className="text-gray-400 text-left border-b border-gray-200">
                          <th className="py-1 pr-2 font-medium w-6">#</th>
                          <th className="py-1 pr-2 font-medium">Ćwiczenie</th>
                          <th className="py-1 pr-2 font-medium">Parametry</th>
                          <th className="py-1 pr-2 font-medium text-right">Wykonano</th>
                          <th className="py-1 pr-2 font-medium text-right">%</th>
                          <th className="py-1 font-medium text-right">Ostatnio</th>
                        </tr>
                      </thead>
                      <tbody>
                        {p.exercises.map((e, i) => (
                          <tr key={e.itemId} className="border-b border-gray-100 break-inside-avoid align-top">
                            <td className="py-1 pr-2 text-gray-400">{i + 1}</td>
                            <td className="py-1 pr-2">
                              <span className="text-gray-900">{e.name}</span>
                              {e.notes && <span className="block text-[10px] text-gray-500 italic">{e.notes}</span>}
                            </td>
                            <td className="py-1 pr-2 text-gray-600">{e.params || "—"}</td>
                            <td className="py-1 pr-2 text-right tabular-nums">
                              {e.daysDone} / {e.programDays} dni
                            </td>
                            <td className="py-1 pr-2 text-right tabular-nums">
                              <Pct value={e.completionPct} />
                            </td>
                            <td className="py-1 text-right text-gray-600">{e.lastDoneAt ? datePl(e.lastDoneAt) : "—"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              ))}
            </div>
          )}
        </Section>

        {/* ── Ból ──────────────────────────────────────────────────────────── */}
        <Section title="Ból w czasie (0–10)">
          <div className="break-inside-avoid">
            <PainTrendChart data={report.pain.daily} from={period.from} to={period.to} />
          </div>
          {report.pain.weekly.length > 0 && (
            <table className="w-full text-[11px] border-collapse mt-3 break-inside-avoid">
              <thead>
                <tr className="text-gray-400 text-left border-b border-gray-200">
                  <th className="py-1 pr-2 font-medium">Tydzień od</th>
                  <th className="py-1 pr-2 font-medium text-right">Średnio</th>
                  <th className="py-1 pr-2 font-medium text-right">Min.</th>
                  <th className="py-1 pr-2 font-medium text-right">Maks.</th>
                  <th className="py-1 font-medium text-right">Liczba ocen</th>
                </tr>
              </thead>
              <tbody>
                {report.pain.weekly.map((w) => (
                  <tr key={w.weekStart} className="border-b border-gray-100">
                    <td className="py-1 pr-2">{dayPl(w.weekStart)}</td>
                    <td className="py-1 pr-2 text-right tabular-nums font-medium">{num(w.avg)}</td>
                    <td className="py-1 pr-2 text-right tabular-nums">{w.min}</td>
                    <td className="py-1 pr-2 text-right tabular-nums">{w.max}</td>
                    <td className="py-1 text-right tabular-nums text-gray-500">{w.n}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Section>

        {/* ── Kwestionariusze ──────────────────────────────────────────────── */}
        <Section title="Kwestionariusze">
          {report.surveys.assignments.length === 0 && report.surveys.results.length === 0 ? (
            <p className="text-[12px] text-gray-400">Brak przypisanych kwestionariuszy.</p>
          ) : (
            <div className="space-y-3">
              {report.surveys.results.length > 0 ? (
                <table className="w-full text-[11px] border-collapse break-inside-avoid">
                  <thead>
                    <tr className="text-gray-400 text-left border-b border-gray-200">
                      <th className="py-1 pr-2 font-medium">Data</th>
                      <th className="py-1 pr-2 font-medium">Kwestionariusz</th>
                      <th className="py-1 font-medium text-right">Wynik</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.surveys.results.map((r) => (
                      <tr key={r.id} className="border-b border-gray-100">
                        <td className="py-1 pr-2">{datePl(r.completedAt)}</td>
                        <td className="py-1 pr-2">{r.surveyName}</td>
                        <td className="py-1 text-right tabular-nums">
                          {r.score !== null ? (
                            <>
                              <span className="font-medium">{num(r.score)}</span>
                              {r.maxScore ? <span className="text-gray-400"> / {r.maxScore} pkt</span> : " pkt"}
                            </>
                          ) : (
                            <span className="text-gray-500">{r.answered} odp.</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <p className="text-[12px] text-gray-400">Brak wypełnionych kwestionariuszy w tym okresie.</p>
              )}
              {report.surveys.assignments.length > 0 && (
                <div className="text-[11px] text-gray-600 break-inside-avoid">
                  <p className="text-gray-400 mb-1">Przypisane:</p>
                  <ul className="space-y-0.5">
                    {report.surveys.assignments.map((a) => (
                      <li key={a.id}>
                        {a.surveyName} <span className="text-gray-400">({a.schedule}, {a.programName})</span> —{" "}
                        {a.due ? (
                          <span className="text-amber-600 font-medium">do wypełnienia</span>
                        ) : (
                          <span className="text-emerald-700">aktualny</span>
                        )}
                        {a.lastResponseAt && <span className="text-gray-400"> · ostatnio {datePl(a.lastResponseAt)}</span>}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </Section>

        {/* ── Uwagi ────────────────────────────────────────────────────────── */}
        <Section title="Uwagi fizjoterapeuty">
          <ClinicianNotesField />
        </Section>

        <p className="text-[9px] text-gray-400 mt-6 leading-relaxed">
          Zaangażowanie = wykonane ćwiczenia / zaplanowane (każde ćwiczenie programu raz dziennie, od startu do końca programu w
          okresie raportu; dzisiejszy dzień liczony, jeśli pacjent już ćwiczył). Ból = ocena pacjenta po sesji ćwiczeń i
          kwestionariusz VAS.
        </p>

        <div className="mt-4 pt-3 border-t border-gray-200 flex items-center justify-between">
          <p className="text-[11px] font-medium" style={{ color: ACCENT }}>
            Raport postępów — {fullName}
          </p>
          <p className="text-[11px] text-gray-400">wygenerowano {datePl(report.generatedAt)}</p>
        </div>
      </div>

      <style>{`
        @media print {
          @page { margin: 1.5cm 1.5cm; size: A4; }
          body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        }
      `}</style>
    </div>
  )
}
