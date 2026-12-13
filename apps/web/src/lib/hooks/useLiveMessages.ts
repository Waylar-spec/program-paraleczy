"use client"

import { useEffect, useRef } from "react"
import type { ChatMessage } from "@/components/chat/ChatBubble"

/**
 * Odświeżanie czatu „na żywo” przez odpytywanie co kilka sekund.
 *
 * Dlaczego nie Supabase Realtime: tabela `messages` nie jest w publikacji Realtime,
 * a pacjent nie ma konta — żeby Realtime mu działał, wiadomości musiałyby być czytelne
 * dla każdego anonimowego klienta. Odpytywanie idzie przez akcje serwerowe, które
 * sprawdzają logowanie (klinicysta) albo kod dostępu (pacjent).
 *
 * Gdy karta jest w tle — nie odpytuje. Po powrocie do karty odświeża od razu.
 */
export function useLiveMessages(
  fetchAll: () => Promise<ChatMessage[]>,
  onMessages: (messages: ChatMessage[]) => void,
  intervalMs = 5000
) {
  const fetchRef = useRef(fetchAll)
  const onRef = useRef(onMessages)
  useEffect(() => {
    fetchRef.current = fetchAll
    onRef.current = onMessages
  })

  useEffect(() => {
    let inFlight = false
    let cancelled = false

    async function tick() {
      if (inFlight || document.hidden) return
      inFlight = true
      try {
        const list = await fetchRef.current()
        // Pusta lista = wygasła sesja / zły kod, nie „wszystko zniknęło” (usuwanie jest miękkie,
        // wiadomości nie ubywa) — nie czyścimy wtedy czatu na ekranie
        if (!cancelled && list.length > 0) onRef.current(list)
      } catch {
        // chwilowy brak sieci — spróbujemy przy następnym takcie
      } finally {
        inFlight = false
      }
    }

    const timer = setInterval(tick, intervalMs)
    const onVisible = () => {
      if (!document.hidden) tick()
    }
    document.addEventListener("visibilitychange", onVisible)
    window.addEventListener("focus", onVisible)

    return () => {
      cancelled = true
      clearInterval(timer)
      document.removeEventListener("visibilitychange", onVisible)
      window.removeEventListener("focus", onVisible)
    }
  }, [intervalMs])
}
