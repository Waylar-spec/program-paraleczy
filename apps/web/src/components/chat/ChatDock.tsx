"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Maximize2, MessageCircle, Search, X } from "lucide-react"
import { getAllConversations, getChatTarget, getUnreadTotal } from "@/lib/actions/adherence"
import { TherapistAvatar } from "@/components/chat/TherapistAvatar"
import { THERAPISTS } from "@/lib/therapist"
import { ChatWindow } from "@/components/chat/ChatWindow"

type Conversation = Awaited<ReturnType<typeof getAllConversations>>[number]

/** Otwiera dymek z rozmową z pacjentem z dowolnego miejsca: window.dispatchEvent(new CustomEvent(OPEN_CHAT_EVENT, { detail: { id, name } })) */
export const OPEN_CHAT_EVENT = "paraleczy:open-chat"

const UNREAD_POLL_MS = 30_000
const LIST_POLL_MS = 15_000

function initials(name: string) {
  return name.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase()
}

function timeLabel(iso: string) {
  const d = new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(iso) ? iso : `${iso.replace(" ", "T")}Z`)
  const now = new Date()
  const sameDay = d.toDateString() === now.toDateString()
  return sameDay
    ? d.toLocaleTimeString("pl-PL", { hour: "2-digit", minute: "2-digit" })
    : d.toLocaleDateString("pl-PL", { day: "numeric", month: "short" })
}

/**
 * Czat jak w Messengerze: dymek w rogu każdej strony panelu. Lista rozmów i okno
 * rozmowy otwierają się na miejscu, bez przechodzenia do Komunikacji.
 * Na profilu pacjenta dymek od razu otwiera rozmowę z tym pacjentem.
 * Na telefonie (dolne menu ma „Czat”) i w samej Komunikacji dymka nie ma.
 */
export function ChatDock() {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const [unread, setUnread] = useState(0)
  const [list, setList] = useState<Conversation[] | null>(null)
  const [query, setQuery] = useState("")
  const [thread, setThread] = useState<{ id: string; name: string } | null>(null)
  const [fetchedTarget, setFetchedTarget] = useState<{ id: string; name: string } | null>(null)

  const hidden = pathname.startsWith("/komunikacja")
  const profileId = useMemo(() => pathname.match(/^\/pacjenci\/([0-9a-f-]{36})/)?.[1] ?? null, [pathname])
  // Pobrany pacjent liczy się tylko na jego własnym profilu
  const profileTarget = fetchedTarget && fetchedTarget.id === profileId ? fetchedTarget : null

  // Licznik nieprzeczytanych — lekko, co 30 s, tylko gdy karta jest widoczna
  useEffect(() => {
    if (hidden) return
    let cancelled = false
    const tick = () => {
      if (document.hidden) return
      getUnreadTotal().then((n) => !cancelled && setUnread(n)).catch(() => {})
    }
    tick()
    const t = setInterval(tick, UNREAD_POLL_MS)
    return () => { cancelled = true; clearInterval(t) }
  }, [hidden])

  // Lista rozmów — gdy okno otwarte
  const loadList = useCallback(() => {
    getAllConversations(false).then((l) => {
      setList(l)
      setUnread(l.reduce((s, c) => s + c.unreadCount, 0))
    }).catch(() => {})
  }, [])
  useEffect(() => {
    if (!open || thread) return
    loadList()
    const t = setInterval(() => !document.hidden && loadList(), LIST_POLL_MS)
    return () => clearInterval(t)
  }, [open, thread, loadList])

  // Profil pacjenta → dymek „Napisz do …”
  useEffect(() => {
    if (!profileId) return
    let cancelled = false
    getChatTarget(profileId).then((t) => !cancelled && setFetchedTarget(t)).catch(() => {})
    return () => { cancelled = true }
  }, [profileId])

  // Otwieranie z innych miejsc (np. przycisk „Napisz” przy pacjencie)
  useEffect(() => {
    const onOpen = (e: Event) => {
      const d = (e as CustomEvent<{ id: string; name: string }>).detail
      if (!d?.id) return
      setThread(d)
      setOpen(true)
    }
    window.addEventListener(OPEN_CHAT_EVENT, onOpen)
    return () => window.removeEventListener(OPEN_CHAT_EVENT, onOpen)
  }, [])

  // Esc zamyka
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false)
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [open])

  if (hidden) return null

  const toggle = () => {
    if (open) { setOpen(false); return }
    // Na profilu pacjenta dymek otwiera od razu rozmowę z nim
    if (profileTarget) setThread(profileTarget)
    setOpen(true)
  }

  const filtered = (list ?? []).filter((c) =>
    `${c.patient.first_name} ${c.patient.last_name}`.toLocaleLowerCase("pl").includes(query.trim().toLocaleLowerCase("pl")),
  )

  return (
    <div className="hidden md:block fixed bottom-6 right-[5.25rem] z-50">
      {open && (
        <div
          role="dialog"
          aria-label="Wiadomości"
          className="absolute bottom-full right-0 mb-3 w-[380px] h-[min(560px,calc(100vh-7rem))] bg-white rounded-[20px] border border-gray-200 shadow-2xl overflow-hidden flex flex-col animate-in fade-in slide-in-from-bottom-2 duration-150"
        >
          {thread ? (
            <ChatWindow
              key={thread.id}
              embedded
              patientId={thread.id}
              patientName={thread.name}
              initialMessages={[]}
              onBack={() => setThread(null)}
            />
          ) : (
            <>
              <div className="flex items-center justify-between px-4 pt-3.5 pb-2 shrink-0">
                <p className="text-[17px] font-semibold text-gray-900">Wiadomości</p>
                <div className="flex items-center gap-1">
                  <Link
                    href="/komunikacja"
                    prefetch={false}
                    onClick={() => setOpen(false)}
                    title="Pełny widok"
                    className="w-8 h-8 rounded-full flex items-center justify-center text-gray-400 hover:text-gray-700 hover:bg-gray-100"
                  >
                    <Maximize2 size={14} />
                  </Link>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    aria-label="Zamknij"
                    className="w-8 h-8 rounded-full flex items-center justify-center text-gray-400 hover:text-gray-700 hover:bg-gray-100"
                  >
                    <X size={15} />
                  </button>
                </div>
              </div>
              <div className="px-4 pb-2 shrink-0">
                <label className="flex items-center gap-2 h-9 px-3 rounded-full bg-gray-100 text-gray-400">
                  <Search size={14} />
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Szukaj rozmowy"
                    className="flex-1 min-w-0 bg-transparent! text-sm text-gray-900 outline-none placeholder:text-gray-400"
                  />
                </label>
              </div>
              {profileTarget && !query && (
                <button
                  type="button"
                  onClick={() => setThread(profileTarget)}
                  className="mx-3 mb-1 flex items-center gap-3 rounded-xl px-3 py-2.5 text-left bg-navy-50 hover:bg-navy-100 transition-colors shrink-0"
                >
                  <span className="w-9 h-9 rounded-full bg-navy-500 text-white text-xs font-semibold flex items-center justify-center shrink-0">
                    {initials(profileTarget.name)}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-gray-900 truncate">Napisz do: {profileTarget.name}</span>
                    <span className="block text-xs text-navy-700">Pacjent otwarty na tej stronie</span>
                  </span>
                </button>
              )}
              <ul className="flex-1 overflow-y-auto px-2 pb-2">
                {list === null && <li className="px-3 py-6 text-center text-sm text-gray-400">Ładowanie…</li>}
                {list !== null && filtered.length === 0 && (
                  <li className="px-3 py-6 text-center text-sm text-gray-400">{query ? "Brak wyników" : "Brak rozmów"}</li>
                )}
                {filtered.map((c) => {
                  const name = `${c.patient.first_name} ${c.patient.last_name}`.trim()
                  const fromMe = c.lastMessage?.sender_type === "practitioner"
                  const bold = c.unreadCount > 0
                  return (
                    <li key={c.patient.id}>
                      <button
                        type="button"
                        onClick={() => setThread({ id: c.patient.id, name })}
                        className="w-full flex items-center gap-3 rounded-xl px-2.5 py-2 text-left hover:bg-gray-50 transition-colors"
                      >
                        <span className="relative w-11 h-11 rounded-full bg-gray-100 text-gray-700 text-sm font-semibold flex items-center justify-center shrink-0">
                          {initials(name)}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className={`block text-sm truncate ${bold ? "font-semibold text-gray-900" : "font-medium text-gray-800"}`}>{name}</span>
                          <span className={`flex gap-1 text-xs truncate ${bold ? "text-gray-900 font-medium" : "text-gray-400"}`}>
                            {c.lastMessage && (
                              <span className="flex shrink-0 items-center gap-1">
                                <TherapistAvatar who={c.lastMessage.therapist} size={16} />
                                {fromMe ? THERAPISTS[c.lastMessage.therapist].short : THERAPISTS[c.lastMessage.therapist].to}:
                              </span>
                            )}
                            <span className="truncate">
                              {c.lastMessage?.content.replace(/\*\*/g, "") ?? ""}
                            </span>
                            {c.lastMessage && <span className="shrink-0">{timeLabel(c.lastMessage.created_at)}</span>}
                          </span>
                        </span>
                        {bold && (
                          <span className="min-w-5 h-5 px-1.5 rounded-full bg-navy-500 text-white text-xs font-semibold flex items-center justify-center shrink-0">
                            {c.unreadCount}
                          </span>
                        )}
                      </button>
                    </li>
                  )
                })}
              </ul>
            </>
          )}
        </div>
      )}

      <button
        type="button"
        onClick={toggle}
        aria-label={open ? "Zamknij wiadomości" : unread ? `Wiadomości (${unread} nieprzeczytanych)` : "Wiadomości"}
        aria-expanded={open}
        title={profileTarget && !open ? `Napisz do: ${profileTarget.name}` : "Wiadomości"}
        className="relative w-12 h-12 rounded-full bg-navy-500 hover:bg-navy-600 text-white shadow-lg flex items-center justify-center transition-transform active:scale-95"
      >
        {open ? <X size={20} /> : <MessageCircle size={22} />}
        {!open && unread > 0 && (
          <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1.5 rounded-full bg-white text-navy-500 text-xs font-bold flex items-center justify-center ring-2 ring-navy-500">
            {unread > 99 ? "99+" : unread}
          </span>
        )}
      </button>
    </div>
  )
}
