import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

// Email verification types Supabase's `verifyOtp` accepts for a token_hash link.
type EmailOtpType = "signup" | "invite" | "magiclink" | "recovery" | "email_change" | "email"

// Shared landing point for Supabase email links (password recovery, invites, etc).
// See: https://supabase.com/docs/guides/auth/server-side/nextjs
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get("code")
  const token_hash = searchParams.get("token_hash")
  const type = searchParams.get("type") as EmailOtpType | null
  // Tylko ścieżka w obrębie aplikacji: "@evil.pl" albo "//evil.pl" po doklejeniu do origin
  // przekierowałyby na obcą domenę (open redirect w linku z maila).
  const rawNext = searchParams.get("next") ?? "/pacjenci"
  const next = /^\/(?![\/\\])/.test(rawNext) ? rawNext : "/pacjenci"

  // Links requested from the browser use PKCE and arrive with `code`;
  // admin-generated links arrive with `token_hash`.
  if (code) {
    const supabase = await createClient()
    await supabase.auth.exchangeCodeForSession(code)
  } else if (token_hash && type) {
    const supabase = await createClient()
    await supabase.auth.verifyOtp({ type, token_hash })
  }

  return NextResponse.redirect(`${origin}${next}`)
}
