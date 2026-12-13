/**
 * Wysyłka SMS przez SMSPlanet — ta sama bramka co w kalendarzu Ordo.
 * Docs: https://smsplanet.pl/doc/slate/index.html
 *
 * Konfiguracja (Vercel → Environment Variables):
 *   SMSPLANET_API_KEY — token API (ten sam co w Ordo: Ustawienia → SMS)
 *   SMSPLANET_FROM    — nazwa nadawcy (max 11 znaków), np. „ParaLeczy”
 */

const SMSPLANET_ENDPOINT = "https://api2.smsplanet.pl/sms"

/** Polskie znaki → ASCII, żeby wiadomość została w GSM-7 (160 znaków na 1 SMS zamiast 70). */
export function normalizeSmsText(text: string): string {
  const map: Record<string, string> = {
    ą: "a", ć: "c", ę: "e", ł: "l", ń: "n", ó: "o", ś: "s", ź: "z", ż: "z",
    Ą: "A", Ć: "C", Ę: "E", Ł: "L", Ń: "N", Ó: "O", Ś: "S", Ź: "Z", Ż: "Z",
  }
  return text.replace(/[ąćęłńóśźżĄĆĘŁŃÓŚŹŻ]/g, (ch) => map[ch] ?? ch)
}

export function formatPhoneForSms(raw: string): string | null {
  const digits = raw.replace(/\D/g, "")
  if (digits.length === 9) return "48" + digits // polski numer bez prefiksu
  if (digits.length >= 10 && digits.length <= 15) return digits
  return null
}

export function isSmsConfigured(): boolean {
  return Boolean(process.env.SMSPLANET_API_KEY)
}

export async function sendSms(rawPhone: string, message: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const token = process.env.SMSPLANET_API_KEY
  if (!token) return { ok: false, error: "SMS nie jest skonfigurowany (brak SMSPLANET_API_KEY)" }

  const phone = formatPhoneForSms(rawPhone)
  if (!phone) return { ok: false, error: `Nieprawidłowy numer telefonu: ${rawPhone}` }

  const params = new URLSearchParams({
    from: process.env.SMSPLANET_FROM || "TEST",
    to: phone,
    msg: normalizeSmsText(message).slice(0, 160),
  })

  try {
    const res = await fetch(SMSPLANET_ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: params.toString(),
    })
    const text = await res.text()

    let data: { errorMsg?: string; errorCode?: string | number; messageId?: string }
    try {
      data = JSON.parse(text)
    } catch {
      console.error("[sms] Nieoczekiwana odpowiedź SMSPlanet:", res.status, text.slice(0, 200))
      return { ok: false, error: `SMSPlanet zwróciło nieoczekiwaną odpowiedź (HTTP ${res.status})` }
    }

    if (data.errorMsg) {
      console.error("[sms] Błąd SMSPlanet:", data.errorMsg, data.errorCode)
      return { ok: false, error: `SMSPlanet: ${data.errorMsg}` }
    }

    console.log("[sms] Wysłano, messageId:", data.messageId)
    return { ok: true }
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    console.error("[sms] Błąd sieci:", msg)
    return { ok: false, error: `Błąd sieci: ${msg}` }
  }
}
