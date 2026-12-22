"use client"

import { useParams, usePathname } from "next/navigation"

const DARK_BG = "#0d0f1a"

/**
 * Tło portalu pacjenta. Start, program, rehabilitacja i edukacja są ciemne (Fizjofy),
 * pozostałe (czat, suplementy, wizyta, kwestionariusze) zostają jasne.
 * Bez tego pasek pb-16 pod ciemną stroną prześwitywał na szaro nad nawigacją,
 * a przewinięcie poza treść pokazywało jasne tło.
 */
export function PatientShell({ children }: { children: React.ReactNode }) {
  const params = useParams()
  const pathname = usePathname()
  const base = `/p/${params?.kod as string}`
  const dark = pathname === base || ["program", "rehabilitacja", "edukacja"].some((s) => pathname.startsWith(`${base}/${s}`))

  return (
    <div
      className={`min-h-screen pb-16 lg:pb-0 lg:pl-60 ${dark ? "" : "bg-gray-50"}`}
      style={dark ? { background: DARK_BG } : undefined}
    >
      {children}
    </div>
  )
}
