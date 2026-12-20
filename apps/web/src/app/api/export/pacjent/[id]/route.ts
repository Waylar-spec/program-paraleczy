import { getAuthUser } from "@/lib/supabase/server"
import { createServiceClient } from "@/lib/supabase/service"
import { buildPatientExportCsv, type PatientExportKind } from "@/lib/analytics/reports"
import { csvResponse, textError, UUID_RE } from "@/lib/analytics/csv-response"

/**
 * „Pobierz dane pacjenta”: /api/export/pacjent/<id>?typ=logi|kwestionariusze
 * Pacjent musi należeć do zalogowanego klinicysty — inaczej 404.
 */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getAuthUser()
  if (!user) return textError("Brak autoryzacji", 401)

  const { id } = await params
  if (!UUID_RE.test(id)) return textError("Nie znaleziono pacjenta", 404)

  const typ = new URL(request.url).searchParams.get("typ") ?? "logi"
  if (typ !== "logi" && typ !== "kwestionariusze") return textError("Nieznany typ eksportu", 400)

  const result = await buildPatientExportCsv(createServiceClient(), user.id, id, typ as PatientExportKind)
  if (!result) return textError("Nie znaleziono pacjenta", 404)
  return csvResponse(result.csv, result.filename)
}
