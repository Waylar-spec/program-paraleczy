import { cache } from "react"
import { createServerClient } from "@supabase/ssr"
import { cookies } from "next/headers"

export async function createClient() {
  const cookieStore = await cookies()

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            )
          } catch {
            // Server Component — ignorujemy
          }
        },
      },
    }
  )
}

/**
 * Zalogowany klinicysta, sprawdzony raz na żądanie.
 *
 * `auth.getUser()` to zapytanie sieciowe do Supabase Auth. Strona pacjenta
 * wywołuje równolegle ~11 akcji i każda sprawdzała użytkownika osobno —
 * `cache` z Reacta sprawia, że w obrębie jednego renderu idzie tylko jedno.
 * Pamięć podręczna żyje tylko przez jedno żądanie, więc nie miesza użytkowników.
 */
export const getAuthUser = cache(async () => {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  return user
})
