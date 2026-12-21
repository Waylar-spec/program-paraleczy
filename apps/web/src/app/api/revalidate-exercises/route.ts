import { NextRequest, NextResponse } from "next/server"
import { revalidateTag } from "next/cache"

// Odświeża cache list po zmianach robionych skryptami bezpośrednio w bazie.
// Domyślnie ćwiczenia; ?tag=templates odświeża szablony.
const ALLOWED = new Set(["exercises", "templates"])

export async function POST(req: NextRequest) {
  const secret = req.headers.get("x-revalidate-secret")
  if (!secret || secret !== process.env.SUPABASE_SECRET_KEY) {
    return NextResponse.json({ error: "Brak autoryzacji" }, { status: 401 })
  }
  const tag = req.nextUrl.searchParams.get("tag") ?? "exercises"
  if (!ALLOWED.has(tag)) return NextResponse.json({ error: "Nieznany tag" }, { status: 400 })
  revalidateTag(tag, "max")
  return NextResponse.json({ ok: true, tag })
}
