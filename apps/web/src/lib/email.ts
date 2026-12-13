import { Resend } from "resend"

const FROM = "Para Leczy <noreply@paraleczy.pl>"
const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://program.paraleczy.pl"

function getResend() {
  return new Resend(process.env.RESEND_API_KEY)
}

export function patientPortalLink(accessCode: string) {
  return `${APP_URL}/p/${accessCode}`
}

export function patientSurveyLink(accessCode: string, assignmentId: string) {
  return `${APP_URL}/p/${accessCode}/kwestionariusze/${assignmentId}`
}

function escapeHtml(text: string) {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
}

async function send(to: string, subject: string, html: string) {
  // Resend nie rzuca wyjątku przy odrzuceniu maila (zły adres, limit, klucz) —
  // zwraca { error }. Bez tego sprawdzenia porażka była niewidoczna.
  const { error } = await getResend().emails.send({ from: FROM, to, subject, html })
  if (error) throw new Error(`Resend: ${error.message}`)
}

/** Ponowna wysyłka linku do panelu pacjenta — np. po zmianie programu albo gdy pacjent zgubił maila. */
export async function sendProgramLinkEmail(params: {
  toEmail: string
  patientName: string
  programNames: string[]
  accessCode: string
  practitionerName: string
}) {
  await send(
    params.toEmail,
    "Twój program ćwiczeń — Para Leczy",
    buildProgramEmail({
      patientName: params.patientName,
      intro: `Twój fizjoterapeuta <strong>${escapeHtml(params.practitionerName)}</strong> przesyła link do Twojego aktualnego programu ćwiczeń.`,
      programNames: params.programNames,
      link: patientPortalLink(params.accessCode),
    })
  )
}

/** Prośba o wypełnienie konkretnego kwestionariusza — link prowadzi prosto do formularza. */
export async function sendSurveyLinkEmail(params: {
  toEmail: string
  patientName: string
  surveyName: string
  link: string
  practitionerName: string
}) {
  await send(
    params.toEmail,
    "Prośba o wypełnienie kwestionariusza — Para Leczy",
    buildProgramEmail({
      patientName: params.patientName,
      intro: `Twój fizjoterapeuta <strong>${escapeHtml(params.practitionerName)}</strong> prosi o wypełnienie krótkiego kwestionariusza. Twoje odpowiedzi pomogą ocenić postępy terapii — zajmie to kilka minut.`,
      programNames: [params.surveyName],
      badgeLabel: "Kwestionariusz",
      ctaLabel: "Wypełnij kwestionariusz →",
      link: params.link,
    })
  )
}

function buildProgramEmail(p: {
  patientName: string
  /** Gotowy HTML — zmienne w nim muszą być już przepuszczone przez escapeHtml */
  intro: string
  programNames: string[]
  link: string
  badgeLabel?: string
  ctaLabel?: string
}) {
  const badgeLabel = p.badgeLabel ?? (p.programNames.length > 1 ? "Programy" : "Program")
  const programBadge = p.programNames.length
    ? `<div style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:10px;padding:16px 20px;margin-bottom:28px">
              <p style="margin:0 0 4px;font-size:11px;font-weight:600;color:#3b82f6;text-transform:uppercase;letter-spacing:.5px">${escapeHtml(badgeLabel)}</p>
              ${p.programNames
                .map((n) => `<p style="margin:0;font-size:17px;font-weight:700;color:#1e3a5f">${escapeHtml(n)}</p>`)
                .join("")}
            </div>`
    : ""

  return `<!DOCTYPE html>
<html lang="pl">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f3f4f6;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f3f4f6;padding:40px 16px">
    <tr><td align="center">
      <table width="100%" style="max-width:520px;background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,.08)">

        <!-- Header -->
        <tr>
          <td style="background:#1e3a5f;padding:28px 32px">
            <p style="margin:0;color:#fff;font-size:20px;font-weight:700;letter-spacing:-0.3px">Para Leczy</p>
            <p style="margin:4px 0 0;color:#93c5fd;font-size:13px">Program ćwiczeń fizjoterapeutycznych</p>
          </td>
        </tr>

        <!-- Body -->
        <tr>
          <td style="padding:32px">
            <p style="margin:0 0 8px;font-size:15px;color:#374151">Cześć, <strong>${escapeHtml(p.patientName)}</strong>!</p>
            <p style="margin:0 0 24px;font-size:15px;color:#6b7280;line-height:1.6">
              ${p.intro}
            </p>

            ${programBadge}

            <!-- CTA button -->
            <table width="100%" cellpadding="0" cellspacing="0">
              <tr>
                <td align="center">
                  <a href="${p.link}"
                     style="display:inline-block;background:#1e3a5f;color:#ffffff;text-decoration:none;font-size:15px;font-weight:600;padding:14px 36px;border-radius:10px;letter-spacing:0.1px">
                    ${escapeHtml(p.ctaLabel ?? "Otwórz program ćwiczeń →")}
                  </a>
                </td>
              </tr>
            </table>

            <p style="margin:24px 0 0;font-size:13px;color:#9ca3af;text-align:center;line-height:1.5">
              Jeśli przycisk nie działa, skopiuj ten link:<br>
              <a href="${p.link}" style="color:#3b82f6;word-break:break-all">${p.link}</a>
            </p>
          </td>
        </tr>

        <!-- Footer -->
        <tr>
          <td style="background:#f9fafb;padding:16px 32px;border-top:1px solid #f3f4f6">
            <p style="margin:0;font-size:12px;color:#9ca3af;text-align:center">
              Para Leczy — Mgr Wojciech Dymek · Fizjoterapia
            </p>
          </td>
        </tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`
}
