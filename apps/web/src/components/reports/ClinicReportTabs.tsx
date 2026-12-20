"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { ArrowDown, ArrowUp, ArrowUpDown, Download } from "lucide-react"
import {
  DEFAULT_SORT,
  ENGAGEMENT_COLUMNS,
  PAIN_COLUMNS,
  SURVEY_COLUMNS,
  datePl,
  sortRows,
  type ClinicReport,
  type ClinicReportKind,
  type Column,
  type SortDir,
} from "@/lib/analytics/reports-shared"

type Props = {
  report: ClinicReport
  initialTab: ClinicReportKind
}

const TABS: { key: ClinicReportKind; label: string }[] = [
  { key: "kwestionariusze", label: "Niewypełnione kwestionariusze" },
  { key: "zaangazowanie", label: "Niskie zaangażowanie" },
  { key: "bol", label: "Wysoki ból" },
]

function painClass(v: number) {
  if (v >= 7) return "text-red-600 font-semibold"
  if (v >= 5) return "text-amber-600 font-medium"
  return "text-gray-700"
}

function pctClass(v: number) {
  if (v < 30) return "text-red-600 font-semibold"
  if (v < 60) return "text-amber-600 font-medium"
  return "text-gray-700"
}

export function ClinicReportTabs({ report, initialTab }: Props) {
  const [tab, setTab] = useState<ClinicReportKind>(initialTab)
  const [sort, setSort] = useState<Record<ClinicReportKind, { key: string; dir: SortDir }>>(DEFAULT_SORT)

  const counts: Record<ClinicReportKind, number> = {
    kwestionariusze: report.surveys.length,
    zaangazowanie: report.engagement.length,
    bol: report.pain.length,
  }

  function selectTab(k: ClinicReportKind) {
    setTab(k)
    const url = new URL(window.location.href)
    url.searchParams.set("zakladka", k)
    window.history.replaceState(null, "", url)
    // formularz progów (strona serwerowa) zachowuje wybraną zakładkę
    const hidden = document.getElementById("raport-zakladka") as HTMLInputElement | null
    if (hidden) hidden.value = k
  }

  function toggleSort(key: string, numeric?: boolean) {
    setSort((s) => {
      const cur = s[tab]
      const dir: SortDir = cur.key === key ? (cur.dir === "asc" ? "desc" : "asc") : numeric ? "desc" : "asc"
      return { ...s, [tab]: { key, dir } }
    })
  }

  const { windowDays, adherenceThreshold, painThreshold } = report.params
  const csvHref =
    `/api/export/raporty?raport=${tab}&okno=${windowDays}&prog=${adherenceThreshold}&bol=${painThreshold}` +
    `&sort=${encodeURIComponent(sort[tab].key)}&dir=${sort[tab].dir}`

  const description: Record<ClinicReportKind, string> = {
    kwestionariusze: "Przypisane kwestionariusze, które pacjent powinien już wypełnić (programy aktywne lub zakończone w ostatnich 14 dniach).",
    zaangazowanie: `Pacjenci z trwającym programem, którzy w ostatnich ${windowDays} dniach (bez dzisiaj) wykonali mniej niż ${adherenceThreshold}% zaplanowanych ćwiczeń. Program liczony jako codzienny.`,
    bol: `Pacjenci, u których średni lub ostatni ból (0–10, oceny po sesjach i kwestionariusz VAS) w ostatnich ${windowDays} dniach wynosi co najmniej ${painThreshold}.`,
  }

  return (
    <div className="space-y-4">
      <div className="flex gap-1 border-b border-gray-200 overflow-x-auto">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => selectTab(t.key)}
            className={`px-3 sm:px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors inline-flex items-center gap-2 whitespace-nowrap ${
              tab === t.key ? "border-navy-500 text-navy-600" : "border-transparent text-gray-500 hover:text-gray-700"
            }`}
          >
            {t.label}
            <span
              className={`min-w-5 px-1.5 rounded-full text-xs leading-5 ${
                counts[t.key] ? "bg-navy-50 text-navy-700" : "bg-gray-100 text-gray-400"
              }`}
            >
              {counts[t.key]}
            </span>
          </button>
        ))}
      </div>

      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 sm:gap-4">
        <p className="text-sm text-gray-500 max-w-3xl">{description[tab]}</p>
        <a
          href={csvHref}
          className="shrink-0 inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-gray-200 bg-white text-sm text-gray-700 hover:bg-gray-50 hover:text-navy-600 transition-colors"
          download
        >
          <Download size={15} />
          Eksport CSV
        </a>
      </div>

      {tab === "kwestionariusze" && (
        <ReportTable
          rows={report.surveys}
          columns={SURVEY_COLUMNS}
          sort={sort.kwestionariusze}
          onSort={toggleSort}
          rowKey={(r) => r.assignmentId}
          empty="Brak zaległych kwestionariuszy."
          render={{
            pacjent: (r) => <PatientLink id={r.patientId} name={r.patientName} />,
            pominiete: (r) => <span className={r.missedCount > 1 ? "text-red-600 font-semibold" : ""}>{r.missedCount}</span>,
            od: (r) => datePl(r.dueSince),
            ostatnio: (r) => (r.lastResponseAt ? datePl(r.lastResponseAt) : <span className="text-gray-400">nigdy</span>),
          }}
        />
      )}

      {tab === "zaangazowanie" && (
        <ReportTable
          rows={report.engagement}
          columns={ENGAGEMENT_COLUMNS}
          sort={sort.zaangazowanie}
          onSort={toggleSort}
          rowKey={(r) => r.patientId}
          empty="Wszyscy pacjenci z trwającym programem są powyżej progu."
          render={{
            pacjent: (r) => <PatientLink id={r.patientId} name={r.patientName} />,
            program: (r) => <span className="text-gray-600">{r.programNames}</span>,
            zaangazowanie: (r) => <span className={pctClass(r.adherencePct)}>{r.adherencePct}%</span>,
            wykonane: (r) => `${String(r.done).replace(".", ",")} / ${String(r.expected).replace(".", ",")}`,
            dni: (r) => `${r.activeDays} / ${r.windowDays}`,
            aktywnosc: (r) => (r.lastActivityAt ? datePl(r.lastActivityAt) : <span className="text-gray-400">brak</span>),
          }}
        />
      )}

      {tab === "bol" && (
        <ReportTable
          rows={report.pain}
          columns={PAIN_COLUMNS}
          sort={sort.bol}
          onSort={toggleSort}
          rowKey={(r) => r.patientId}
          empty="Brak pacjentów z bólem powyżej progu."
          render={{
            pacjent: (r) => <PatientLink id={r.patientId} name={r.patientName} />,
            srednia: (r) => <span className={painClass(r.avgPain)}>{r.avgPain.toLocaleString("pl-PL")}</span>,
            max: (r) => <span className={painClass(r.maxPain)}>{r.maxPain}</span>,
            ostatni: (r) => <span className={painClass(r.lastPain)}>{r.lastPain}</span>,
            trend: (r) =>
              r.trend === null ? (
                <span className="text-gray-400">—</span>
              ) : (
                <span className={r.trend > 0 ? "text-red-600" : r.trend < 0 ? "text-emerald-600" : "text-gray-500"}>
                  {r.trend > 0 ? "▲ +" : r.trend < 0 ? "▼ " : ""}
                  {r.trend.toLocaleString("pl-PL")}
                </span>
              ),
            data: (r) => datePl(r.lastPainAt),
          }}
        />
      )}

      <p className="text-xs text-gray-400">
        Wygenerowano {new Date(report.generatedAt).toLocaleString("pl-PL")} · {report.durationMs} ms
      </p>
    </div>
  )
}

function PatientLink({ id, name }: { id: string; name: string }) {
  return (
    <Link href={`/pacjenci/${id}`} prefetch={false} className="font-medium text-gray-900 hover:text-navy-600 hover:underline">
      {name}
    </Link>
  )
}

function ReportTable<T>({
  rows,
  columns,
  sort,
  onSort,
  render,
  rowKey,
  empty,
}: {
  rows: T[]
  columns: Column<T>[]
  sort: { key: string; dir: SortDir }
  onSort: (key: string, numeric?: boolean) => void
  render: Partial<Record<string, (r: T) => React.ReactNode>>
  rowKey: (r: T) => string
  empty: string
}) {
  const sorted = useMemo(() => sortRows(rows, columns, sort.key, sort.dir), [rows, columns, sort])

  if (!rows.length) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 py-12 text-center text-sm text-gray-400">{empty}</div>
    )
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-gray-200 bg-gray-50/60">
            {columns.map((c) => {
              const active = sort.key === c.key
              const Icon = !active ? ArrowUpDown : sort.dir === "asc" ? ArrowUp : ArrowDown
              return (
                <th
                  key={c.key}
                  scope="col"
                  aria-sort={active ? (sort.dir === "asc" ? "ascending" : "descending") : "none"}
                  className={`px-4 py-2.5 font-medium text-gray-500 text-xs uppercase tracking-wide ${c.numeric ? "text-right" : "text-left"}`}
                >
                  <button
                    type="button"
                    onClick={() => onSort(c.key, c.numeric)}
                    className={`inline-flex items-center gap-1 hover:text-gray-800 ${active ? "text-navy-600" : ""}`}
                  >
                    {c.label}
                    <Icon size={12} className={active ? "" : "opacity-40"} />
                  </button>
                </th>
              )
            })}
          </tr>
        </thead>
        <tbody>
          {sorted.map((r) => (
            <tr key={rowKey(r)} className="border-b border-gray-100 last:border-0 hover:bg-gray-50/60">
              {columns.map((c) => (
                <td key={c.key} className={`px-4 py-2.5 text-gray-700 ${c.numeric ? "text-right tabular-nums" : ""}`}>
                  {render[c.key] ? render[c.key]!(r) : String(c.csv(r) ?? "—")}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
