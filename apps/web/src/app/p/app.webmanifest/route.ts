import { patientManifest } from "@/lib/web-app"

export const dynamic = "force-static"

export function GET() {
  return patientManifest("/p")
}
