"use client"

import { useState, useEffect, useRef } from "react"
import Link from "next/link"
import { ArrowLeft, X } from "lucide-react"
import { sendPatientMessage, getPatientMessages, markPatientMessagesRead } from "@/lib/actions/patient-chat"
import { useLiveMessages } from "@/lib/hooks/useLiveMessages"
import { MessageComposer, type ComposerHandle } from "@/components/chat/MessageComposer"
import { ChatBubble, type ChatMessage as Message } from "@/components/chat/ChatBubble"
import { TherapistAvatar } from "@/components/chat/TherapistAvatar"
import { THERAPIST } from "@/lib/therapist"
import { toast } from "sonner"

interface Props {
  patientId?: string
  patientName?: string
  kod: string
  initialMessages: Message[]
  /** W dymku (PatientChatHead): wypełnia okienko, wiadomości dociąga sam, krzyżyk zamyka. */
  embedded?: boolean
  onClose?: () => void
}

const hasUnread = (list: Message[]) => list.some((m) => m.sender_type === "practitioner" && !m.read_at && !m.deleted_at)

export function PatientChatWindow({ kod, initialMessages, embedded = false, onClose }: Props) {
  const [messages, setMessages] = useState<Message[]>(initialMessages)
  const [text, setText] = useState("")
  const [sending, setSending] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)
  const composerRef = useRef<ComposerHandle>(null)

  const count = messages.length
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: embedded ? "auto" : "smooth" })
  }, [count, embedded])

  function upsert(msg: Message) {
    setMessages((prev) =>
      prev.some((m) => m.id === msg.id) ? prev.map((m) => (m.id === msg.id ? { ...m, ...msg } : m)) : [...prev, msg]
    )
  }

  // Otwarcie rozmowy = odpowiedzi fizjoterapeuty przeczytane; w dymku pobieramy wiadomości od razu
  useEffect(() => {
    let cancelled = false
    if (embedded) {
      getPatientMessages(kod).then((list) => {
        if (cancelled) return
        setMessages(list)
        if (hasUnread(list)) markPatientMessagesRead(kod)
      })
    } else if (hasUnread(initialMessages)) {
      markPatientMessagesRead(kod)
    }
    return () => { cancelled = true }
  }, [embedded, kod, initialMessages])

  // Odpowiedzi fizjoterapeuty i zmiany — odpytywanie co 5 s przez kod dostępu (patrz useLiveMessages)
  useLiveMessages(
    () => getPatientMessages(kod),
    (list) => {
      setMessages(list)
      if (hasUnread(list)) markPatientMessagesRead(kod)
    }
  )

  async function handleSend() {
    const trimmed = text.trim()
    if (!trimmed || sending) return
    setSending(true)
    setText("")
    try {
      upsert(await sendPatientMessage(kod, trimmed))
    } catch {
      toast.error("Błąd wysyłania")
      setText(trimmed)
    } finally {
      setSending(false)
      composerRef.current?.focus()
    }
  }

  // „Wyświetlono” tylko pod ostatnią własną wiadomością (jak w Messengerze)
  const lastMineId = [...messages].reverse().find((m) => m.sender_type === "patient" && !m.deleted_at)?.id

  return (
    <div className={embedded ? "flex flex-col h-full min-h-0 bg-white" : "flex flex-col h-[calc(100dvh-3.5rem)] max-lg:-mb-2 max-w-2xl mx-auto bg-white lg:my-6 lg:h-[calc(100vh-3rem)] lg:overflow-hidden lg:rounded-[24px]"}>
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-3 bg-white border-b border-gray-200 shrink-0">
        {!embedded && (
          <Link href={`/p/${kod}`} prefetch={false} aria-label="Wróć" className="p-2.5 -ml-2.5 rounded-full hover:bg-gray-100 text-gray-500">
            <ArrowLeft size={20} />
          </Link>
        )}
        <TherapistAvatar size={40} />
        <div className="min-w-0 flex-1">
          <p className="font-brand text-[18px] font-semibold text-gray-900 truncate">{THERAPIST.name}</p>
          <p className="text-[14px] text-gray-600">{THERAPIST.role}</p>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Zamknij czat"
            className="w-9 h-9 -mr-1.5 rounded-full flex items-center justify-center text-gray-500 hover:bg-gray-100"
          >
            <X size={18} />
          </button>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-2.5 bg-white">
        {messages.length === 0 && (
          <div className="flex flex-col items-center text-center pt-8 pb-4 px-6">
            <TherapistAvatar size={72} />
            <p className="mt-3 font-brand text-[20px] font-semibold text-gray-900">{THERAPIST.name}</p>
            <p className="mt-1 text-[16px] leading-[24px] text-gray-600">
              Napisz, jeśli coś boli, ćwiczenie jest niejasne albo chcesz o coś zapytać.
            </p>
          </div>
        )}
        {messages.map((msg) => (
          <ChatBubble
            key={msg.id}
            msg={msg}
            mine={msg.sender_type === "patient"}
            avatar={<TherapistAvatar size={28} />}
            showRead={msg.id === lastMineId}
          />
        ))}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <MessageComposer
        ref={composerRef}
        value={text}
        onChange={setText}
        onSubmit={handleSend}
        disabled={sending}
        inset="px-3"
        placeholder="Napisz wiadomość..."
      />
    </div>
  )
}
