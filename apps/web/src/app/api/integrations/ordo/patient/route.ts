import { timingSafeEqual } from "crypto"
import { NextRequest, NextResponse } from "next/server"
import { revalidatePath } from "next/cache"
import { z } from "zod"
import { upsertPatientFromOrdo } from "@/lib/ordo-sync"

/**
 * POST /api/integrations/ordo/patient — wywoływane przez kalendarz Ordo, gdy pojawia się
 * nowy pacjent albo wizyta. Autoryzacja: nagłówek `Authorization: Bearer <ORDO_SYNC_SECRET>`
 * (ten sam sekret ustawiony w obu projektach na Vercelu).
 */

const bodySchema = z.object({
  ordoPatientId: z.string().max(64).nullish(),
  name: z.string().trim().min(1).max(200),
  email: z.string().max(200).nullish(),
  phone: z.string().max(40).nullish(),
  visitAt: z.string().max(40).nullish(),
})

function authorized(req: NextRequest) {
  const secret = process.env.ORDO_SYNC_SECRET
  if (!secret) return false
  const given = Buffer.from(req.headers.get("authorization") ?? "")
  const expected = Buffer.from(`Bearer ${secret}`)
  return given.length === expected.length && timingSafeEqual(given, expected)
}

export async function POST(req: NextRequest) {
  if (!authorized(req)) {
    return NextResponse.json({ error: "Brak autoryzacji" }, { status: 401 })
  }

  const parsed = bodySchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) {
    return NextResponse.json({ error: "Nieprawidłowe dane", issues: parsed.error.issues }, { status: 400 })
  }

  try {
    const result = await upsertPatientFromOrdo(parsed.data)
    if (result.action !== "unchanged") revalidatePath("/pacjenci")
    console.log("[ordo-sync]", result.action, result.patientId)
    return NextResponse.json(result)
  } catch (e) {
    console.error("[ordo-sync] Błąd:", e)
    return NextResponse.json({ error: "Błąd zapisu" }, { status: 500 })
  }
}
