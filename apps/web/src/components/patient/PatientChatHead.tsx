"use client"

import { useEffect, useState } from "react"
import { useParams, usePathname } from "next/navigation"
import { getPatientUnread } from "@/lib/actions/patient-chat"
import { PatientChatWindow } from "@/components/patient/PatientChatWindow"
import { TherapistAvatar } from "@/components/chat/TherapistAvatar"
import { THERAPIST } from "@/lib/therapist"

const UNREAD_POLL_MS = 30_000

/**
 * Czat jak w Messengerze po stronie pacjenta: zdjęcie fizjoterapeuty w kółku w rogu ekranu
 * (z licznikiem nowych wiadomości). Klik otwiera rozmowę na miejscu — na telefonie
 * na cały ekran, na komputerze jako okienko w rogu.
 * Nie ma go na stronie czatu, a na telefonie na ekranie programu (tam dół zajmuje „Start”).
 */
export function PatientChatHead() {
  const params = useParams()
  const pathname = usePathname()
  const kod = (params?.kod as string) ?? ""
  const base = `/p/${kod}`
  const [open, setOpen] = useState(false)
  const [unread, setUnread] = useState(0)

  const onChatPage = pathname.startsWith(`${base}/czat`)
  const onProgram = pathname.startsWith(`${base}/program`)

  useEffect(() => {
    if (!kod || onChatPage || open) return
    let cancelled = false
    const tick = () => {
      if (document.hidden) return
      getPatientUnread(kod).then((n) => !cancelled && setUnread(n)).catch(() => {})
    }
    tick()
    const t = setInterval(tick, UNREAD_POLL_MS)
    return () => { cancelled = true; clearInterval(t) }
  }, [kod, onChatPage, open])

  // Esc zamyka; na telefonie blokujemy przewijanie strony pod czatem
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false)
    window.addEventListener("keydown", onKey)
    const mobile = window.matchMedia("(max-width: 1023px)").matches
    const prev = document.body.style.overflow
    if (mobile) document.body.style.overflow = "hidden"
    return () => {
      window.removeEventListener("keydown", onKey)
      document.body.style.overflow = prev
    }
  }, [open])

  if (!kod || onChatPage) return null

  const openChat = () => {
    setUnread(0)
    setOpen(true)
  }

  return (
    <>
      {open && (
        <div
          role="dialog"
          aria-label={`Czat: ${THERAPIST.name}`}
          className="fixed inset-0 z-[45] flex flex-col bg-gray-50 lg:inset-auto lg:bottom-24 lg:right-6 lg:w-[380px] lg:h-[min(580px,calc(100vh-8rem))] lg:rounded-2xl lg:border lg:border-gray-200 lg:shadow-2xl lg:overflow-hidden animate-in fade-in slide-in-from-bottom-3 duration-150"
          style={{ paddingTop: "env(safe-area-inset-top)", paddingBottom: "env(safe-area-inset-bottom)" }}
        >
          <PatientChatWindow kod={kod} initialMessages={[]} embedded onClose={() => setOpen(false)} />
        </div>
      )}

      <button
        type="button"
        onClick={open ? () => setOpen(false) : openChat}
        aria-label={open ? "Zamknij czat" : unread ? `Czat z fizjoterapeutą — ${unread} nowe` : "Napisz do fizjoterapeuty"}
        aria-expanded={open}
        className={`fixed z-40 right-4 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] lg:right-6 lg:bottom-6 rounded-full shadow-[0_6px_24px_rgba(0,0,0,0.35)] ring-2 ring-white/90 transition-transform active:scale-95 hover:scale-105 ${
          open ? "hidden lg:block" : ""
        } ${onProgram ? "hidden lg:block" : ""}`}
      >
        <TherapistAvatar size={56} />
        {!open && unread > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[22px] h-[22px] px-1.5 rounded-full bg-[#e5323c] text-white text-[12px] font-bold flex items-center justify-center ring-2 ring-white">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>
    </>
  )
}
