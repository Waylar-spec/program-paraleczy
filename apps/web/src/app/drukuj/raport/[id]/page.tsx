import type { Metadata } from "next"
import { notFound, redirect } from "next/navigation"
import { getAuthUser } from "@/lib/supabase/server"
import { createServiceClient } from "@/lib/supabase/service"
import { buildPatientReport, PATIENT_PERIOD_OPTIONS } from "@/lib/analytics/reports"
import { UUID_RE } from "@/lib/analytics/csv-response"
import { PrintButton } from "@/components/print/PrintButton"
import { PatientReport } from "@/components/reports/PatientReport"

export const metadata: Metadata = { title: "Raport postępów", robots: { index: false, follow: false } }

const PERIOD_LABELS: Record<number, string> = { 14: "14 dni", 30: "30 dni", 90: "90 dni", 180: "180 dni", 0: "Cały okres" }

export default async function RaportPacjentaPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ dni?: string }>
}) {
  const [{ id }, { dni }] = await Promise.all([params, searchParams])
  const user = await getAuthUser()
  if (!user) redirect("/login")
  if (!UUID_RE.test(id)) notFound()

  const n = Number(dni ?? 30)
  const days = (PATIENT_PERIOD_OPTIONS as readonly number[]).includes(n) ? n : 30

  const report = await buildPatientReport(createServiceClient(), user.id, id, days)
  if (!report) notFound()

  return (
    <>
      <div className="print:hidden fixed top-4 right-4 flex items-center gap-2 z-50 bg-white/90 backdrop-blur rounded-xl p-1.5 border border-gray-200 shadow-sm">
        <a
          href={`/pacjenci/${id}`}
          className="h-9 px-3 rounded-full text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors inline-flex items-center"
        >
          ← Profil
        </a>
        <form method="get" className="flex items-center gap-1.5">
          <label htmlFor="dni" className="text-xs text-gray-500">
            Okres
          </label>
          <select
            id="dni"
            name="dni"
            defaultValue={days}
            className="h-9 px-2 text-sm border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-navy-400"
          >
            {PATIENT_PERIOD_OPTIONS.map((d) => (
              <option key={d} value={d}>
                {PERIOD_LABELS[d]}
              </option>
            ))}
          </select>
          <button type="submit" className="h-9 px-3 rounded-full border border-gray-300 text-sm text-gray-700 hover:bg-gray-50">
            Pokaż
          </button>
        </form>
        <a
          href={`/api/export/pacjent/${id}?typ=logi`}
          className="h-9 px-3 rounded-full border border-gray-300 text-sm text-gray-700 hover:bg-gray-50 inline-flex items-center"
        >
          CSV
        </a>
        <PrintButton />
      </div>

      <PatientReport report={report} />
    </>
  )
}
