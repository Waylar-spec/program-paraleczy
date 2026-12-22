import { redirect } from "next/navigation"
import { getAuthUser } from "@/lib/supabase/server"
import { createServiceClient } from "@/lib/supabase/service"
import { buildClinicReport } from "@/lib/analytics/reports"
import {
  ADHERENCE_OPTIONS,
  PAIN_OPTIONS,
  WINDOW_OPTIONS,
  parseClinicParams,
  type ClinicReportKind,
} from "@/lib/analytics/reports-shared"
import { ClinicReportTabs } from "@/components/reports/ClinicReportTabs"

const TAB_KEYS: ClinicReportKind[] = ["kwestionariusze", "zaangazowanie", "bol"]

export default async function RaportyPage({
  searchParams,
}: {
  searchParams: Promise<{ okno?: string; prog?: string; bol?: string; zakladka?: string }>
}) {
  const sp = await searchParams
  const user = await getAuthUser()
  if (!user) redirect("/login")

  const params = parseClinicParams(sp)
  const initialTab = TAB_KEYS.includes(sp.zakladka as ClinicReportKind) ? (sp.zakladka as ClinicReportKind) : "zaangazowanie"
  const report = await buildClinicReport(createServiceClient(), user.id, params)

  const selectClass =
    "h-11 px-2.5 text-sm border border-gray-200 rounded-[14px] bg-white focus:outline-none focus:ring-2 focus:ring-navy-300"

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-[32px] font-semibold leading-[1.1] text-gray-900">Raporty</h1>
          <p className="text-sm text-gray-500 mt-1">Pacjenci, którzy wymagają uwagi — z eksportem do Excela (CSV)</p>
        </div>

        {/* Zwykły formularz GET — działa bez JavaScriptu */}
        <form method="get" className="flex items-end gap-3 flex-wrap">
          <input type="hidden" id="raport-zakladka" name="zakladka" defaultValue={initialTab} />
          <label className="text-xs text-gray-500 space-y-1">
            <span className="block">Okres</span>
            <select name="okno" defaultValue={params.windowDays} className={selectClass}>
              {WINDOW_OPTIONS.map((d) => (
                <option key={d} value={d}>
                  ostatnie {d} dni
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs text-gray-500 space-y-1">
            <span className="block">Niskie zaangażowanie</span>
            <select name="prog" defaultValue={params.adherenceThreshold} className={selectClass}>
              {ADHERENCE_OPTIONS.map((p) => (
                <option key={p} value={p}>
                  poniżej {p}%
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs text-gray-500 space-y-1">
            <span className="block">Wysoki ból</span>
            <select name="bol" defaultValue={params.painThreshold} className={selectClass}>
              {PAIN_OPTIONS.map((p) => (
                <option key={p} value={p}>
                  od {p}/10
                </option>
              ))}
            </select>
          </label>
          <button
            type="submit"
            className="h-9 px-4 rounded-full bg-navy-500 hover:bg-navy-600 text-white text-sm font-medium transition-colors"
          >
            Zastosuj
          </button>
        </form>
      </div>

      <ClinicReportTabs report={report} initialTab={initialTab} />
    </div>
  )
}
