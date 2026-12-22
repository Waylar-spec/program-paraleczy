"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { verifyAccessCode } from "@/lib/actions/patient-portal"
import { isInstalledApp } from "./install-state"

const KEY = "paraleczy:kod"

/**
 * Tylko w aplikacji z ekranu głównego: kto dodał ją ze strony logowania, wpisuje kod raz.
 * W zwykłej przeglądarce kodu nie zapisujemy, bo to może być cudzy komputer.
 */
export function RememberCode({ kod }: { kod: string }) {
  useEffect(() => {
    try {
      if (isInstalledApp()) localStorage.setItem(KEY, kod)
    } catch {}
  }, [kod])
  return null
}

export function OpenRememberedCode() {
  const router = useRouter()
  useEffect(() => {
    let cancelled = false
    let kod: string | null = null
    try {
      kod = isInstalledApp() ? localStorage.getItem(KEY) : null
    } catch {}
    if (!kod) return
    const saved = kod
    verifyAccessCode(saved)
      .then((ok) => {
        if (cancelled) return
        if (ok) router.replace(`/p/${saved}`)
        else localStorage.removeItem(KEY)
      })
      .catch(() => {}) // brak sieci — zostaje pole na kod
    return () => { cancelled = true }
  }, [router])
  return null
}
