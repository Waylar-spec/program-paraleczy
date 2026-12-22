import { patientManifest } from "@/lib/web-app"

/** Osobny manifest dla każdego kodu: ikona otwiera od razu program tego pacjenta, bez wpisywania kodu. */
export async function GET(_req: Request, { params }: { params: Promise<{ kod: string }> }) {
  const kod = (await params).kod.toUpperCase()
  if (!/^[A-Z0-9]{8}$/.test(kod)) return new Response(null, { status: 404 })
  return patientManifest(`/p/${kod}`)
}
