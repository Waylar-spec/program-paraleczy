import { getAuthUser } from "@/lib/supabase/server"
import { createServiceClient } from "@/lib/supabase/service"
import { buildClinicReport, clinicReportCsv } from "@/lib/analytics/reports"
import { parseClinicParams, dayKey, type ClinicReportKind, type SortDir } from "@/lib/analytics/reports-shared"
import { csvResponse, textError } from "@/lib/analytics/csv-response"

const KINDS: ClinicReportKind[] = ["kwestionariusze", "zaangazowanie", "bol"]

/**
 * CSV raportu kliniki: /api/export/raporty?raport=zaangazowanie&okno=14&prog=50&bol=7&sort=…&dir=asc
 * Tylko zalogowany klinicysta i tylko jego pacjenci (id z sesji, nie z adresu).
 */
export async function GET(request: Request) {
  const user = await getAuthUser()
  if (!user) return textError("Brak autoryzacji", 401)

  const sp = new URL(request.url).searchParams
  const kind = sp.get("raport") as ClinicReportKind
  if (!KINDS.includes(kind)) return textError("Nieznany raport", 400)

  const params = parseClinicParams({
    okno: sp.get("okno") ?? undefined,
    prog: sp.get("prog") ?? undefined,
    bol: sp.get("bol") ?? undefined,
  })
  const dir: SortDir | undefined = sp.get("dir") === "asc" ? "asc" : sp.get("dir") === "desc" ? "desc" : undefined
  const sort = sp.get("sort") ?? undefined

  const report = await buildClinicReport(createServiceClient(), user.id, params)
  const csv = clinicReportCsv(report, kind, sort, dir)
  return csvResponse(csv, `raport-${kind}-${dayKey(new Date())}.csv`)
}
