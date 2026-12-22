import type { ReactNode } from "react"
import type { TherapistId } from "@/lib/therapist"
import { MessageContent } from "@/components/chat/MessageContent"

export type ChatMessage = {
  id: string
  sender_type: string
  content: string
  read_at: string | null
  created_at: string
  edited_at?: string | null
  deleted_at?: string | null
  /** Fizjoterapeuta, z którym pacjent pisze. */
  therapist?: TherapistId
}

export function formatChatTime(iso: string) {
  const d = new Date(iso)
  if (d.toDateString() === new Date().toDateString()) {
    return d.toLocaleTimeString("pl-PL", { hour: "2-digit", minute: "2-digit" })
  }
  return d.toLocaleDateString("pl-PL", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })
}

/** Wspólny dymek wiadomości dla panelu klinicysty i aplikacji pacjenta. */
export function ChatBubble({
  msg,
  mine,
  actions,
  highlighted,
  avatar,
  showRead,
  person,
}: {
  msg: ChatMessage
  mine: boolean
  /** Przyciski (edytuj/usuń) pokazywane obok dymka po najechaniu. */
  actions?: ReactNode
  highlighted?: boolean
  /** Jak w Messengerze: zdjęcie nadawcy obok przychodzącej wiadomości. */
  avatar?: ReactNode
  /** Pod własną wiadomością „Wyświetlono”, gdy druga strona ją przeczytała. */
  showRead?: boolean
  /** W panelu: „do Asi” przy wiadomości pacjenta, „Asia” przy odpowiedzi. */
  person?: ReactNode
}) {
  const deleted = Boolean(msg.deleted_at)

  return (
    <div className={`group flex items-end gap-2 ${mine ? "justify-end" : "justify-start"}`}>
      {!mine && avatar && <div className="mb-6 shrink-0">{avatar}</div>}
      <div className={`flex items-center gap-1.5 max-w-[85%] lg:max-w-xl ${mine ? "flex-row" : "flex-row-reverse"}`}>
        {actions && !deleted && (
          <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
            {actions}
          </div>
        )}
        <div className={`flex flex-col gap-1 min-w-0 ${mine ? "items-end" : "items-start"}`}>
          {deleted ? (
            <div className="px-4 py-2.5 rounded-2xl text-sm italic text-gray-400 border border-dashed border-gray-200 bg-white">
              Wiadomość usunięta
            </div>
          ) : (
            <div
              className={`px-4 py-2.5 rounded-[20px] text-[15px] leading-[22px] transition-shadow ${
                mine
                  ? "bg-navy-500 text-white rounded-br-md"
                  : "bg-gray-100 text-gray-900 rounded-bl-md"
              } ${highlighted ? "ring-2 ring-offset-2 ring-navy-300" : ""}`}
            >
              <MessageContent text={msg.content} mine={mine} />
            </div>
          )}
          <span className="text-[13px] text-gray-500 px-1">
            {person}
            {formatChatTime(msg.created_at)}
            {msg.edited_at && !deleted && <span>, edytowano</span>}
            {showRead && mine && msg.read_at && !deleted && <span>, wyświetlono</span>}
          </span>
        </div>
      </div>
    </div>
  )
}
