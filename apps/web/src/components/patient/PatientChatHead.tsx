"use client"

import { useEffect, useState } from "react"
import { useParams, usePathname } from "next/navigation"
import { MessageCircle, X } from "lucide-react"
import { getPatientUnread } from "@/lib/actions/patient-chat"
import { PatientChatWindow } from "@/components/patient/PatientChatWindow"
import { TherapistAvatar } from "@/components/chat/TherapistAvatar"
import { THERAPISTS, THERAPIST_IDS, type TherapistId } from "@/lib/therapist"

const UNREAD_POLL_MS = 30_000

function Badge({ n }: { n: number }) {
  if (n <= 0) return null
  return (
    <span className="absolute -right-1 -top-1 flex h-[22px] min-w-[22px] items-center justify-center rounded-full bg-[#e5323c] px-1.5 text-[12px] font-bold text-white ring-2 ring-white">
      {n > 9 ? "9+" : n}
    </span>
  )
}

/**
 * Czat po stronie pacjenta: ikonka wiadomości w rogu. Klik rozwija zdjęcia fizjoterapeutów,
 * a wybrana osoba otwiera rozmowę na miejscu — na telefonie na cały ekran, na komputerze
 * jako okienko w rogu. Nie ma go na stronie czatu, a na telefonie na ekranie programu
 * (tam dół zajmuje „Start”).
 */
export function PatientChatHead() {
  const params = useParams()
  const pathname = usePathname()
  const kod = (params?.kod as string) ?? ""
  const base = `/p/${kod}`
  const [open, setOpen] = useState<TherapistId | null>(null)
  const [picking, setPicking] = useState(false)
  const [unread, setUnread] = useState<Record<TherapistId, number>>({ wojtek: 0, asia: 0 })
  const total = unread.wojtek + unread.asia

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
    if (!open && !picking) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return
      setOpen(null)
      setPicking(false)
    }
    window.addEventListener("keydown", onKey)
    const mobile = window.matchMedia("(max-width: 1023px)").matches
    const prev = document.body.style.overflow
    if (open && mobile) document.body.style.overflow = "hidden"
    return () => {
      window.removeEventListener("keydown", onKey)
      document.body.style.overflow = prev
    }
  }, [open, picking])

  if (!kod || onChatPage) return null

  const choose = (who: TherapistId) => {
    setUnread((u) => ({ ...u, [who]: 0 }))
    setPicking(false)
    setOpen(who)
  }
  const active = open !== null || picking

  return (
    <>
      {open && (
        <div
          role="dialog"
          aria-label={`Czat: ${THERAPISTS[open].name}`}
          className="fixed inset-0 z-[45] flex flex-col bg-white lg:inset-auto lg:bottom-24 lg:right-6 lg:w-[380px] lg:h-[min(580px,calc(100vh-8rem))] lg:rounded-2xl lg:border lg:border-gray-200 lg:shadow-2xl lg:overflow-hidden animate-in fade-in slide-in-from-bottom-3 duration-150"
          style={{ paddingTop: "env(safe-area-inset-top)", paddingBottom: "env(safe-area-inset-bottom)" }}
        >
          <PatientChatWindow key={open} who={open} kod={kod} initialMessages={[]} embedded onClose={() => setOpen(null)} />
        </div>
      )}

      {picking && <div aria-hidden className="fixed inset-0 z-[39] bg-gray-900/30 animate-in fade-in duration-150" onClick={() => setPicking(false)} />}

      <div
        className={`fixed right-4 z-40 flex flex-col items-end gap-3 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] lg:right-6 lg:bottom-6 ${
          open || onProgram ? "max-lg:hidden" : ""
        }`}
      >
        {picking && (
          <ul id="czat-osoby" aria-label="Do kogo chcesz napisać?" className="flex flex-col items-end gap-3 animate-in fade-in slide-in-from-bottom-3 duration-150">
            {THERAPIST_IDS.map((id) => (
              <li key={id}>
                <button
                  type="button"
                  onClick={() => choose(id)}
                  aria-label={`Napisz: ${THERAPISTS[id].name}${unread[id] ? `, nowe wiadomości: ${unread[id]}` : ""}`}
                  className="group flex items-center gap-3 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy-500"
                >
                  <span className="rounded-full bg-white px-4 py-2.5 text-[16px] font-semibold text-gray-900 shadow-[0_4px_16px_rgba(26,26,46,0.18)]">
                    {THERAPISTS[id].name}
                  </span>
                  <span className="relative rounded-full shadow-[0_4px_16px_rgba(26,26,46,0.22)] ring-2 ring-white transition-transform group-active:scale-95">
                    <TherapistAvatar who={id} size={56} />
                    <Badge n={unread[id]} />
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
        <button
          type="button"
          onClick={() => {
            if (open) setOpen(null)
            else setPicking(!picking)
          }}
          aria-label={open ? "Zamknij czat" : picking ? "Zamknij wybór osoby" : total ? `Wiadomości, nowe: ${total}` : "Napisz do fizjoterapeuty"}
          aria-expanded={active}
          aria-controls={picking ? "czat-osoby" : undefined}
          className="relative flex h-14 w-14 items-center justify-center rounded-full bg-navy-500 text-white shadow-[0_4px_16px_rgba(26,26,46,0.22)] transition-[transform,background-color] hover:bg-navy-600 active:scale-95"
        >
          {active ? <X size={24} /> : <MessageCircle size={26} />}
          {!active && <Badge n={total} />}
        </button>
      </div>
    </>
  )
}
