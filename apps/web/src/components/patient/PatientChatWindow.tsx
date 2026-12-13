"use client"

import { useState, useEffect, useRef } from "react"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { sendPatientMessage } from "@/lib/actions/patient-chat"
import { MessageComposer, type ComposerHandle } from "@/components/chat/MessageComposer"
import { ChatBubble, type ChatMessage as Message } from "@/components/chat/ChatBubble"
import { toast } from "sonner"

interface Props {
  patientId: string
  patientName: string
  kod: string
  initialMessages: Message[]
}

export function PatientChatWindow({ patientId, patientName, kod, initialMessages }: Props) {
  const [messages, setMessages] = useState<Message[]>(initialMessages)
  const [text, setText] = useState("")
  const [sending, setSending] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)
  const composerRef = useRef<ComposerHandle>(null)

  const count = messages.length
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [count])

  function upsert(msg: Message) {
    setMessages((prev) =>
      prev.some((m) => m.id === msg.id) ? prev.map((m) => (m.id === msg.id ? { ...m, ...msg } : m)) : [...prev, msg]
    )
  }

  useEffect(() => {
    const supabase = createClient()
    const channel = supabase
      .channel(`patient-chat:${patientId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `patient_id=eq.${patientId}`,
        },
        (payload) => upsert(payload.new as Message)
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "messages", filter: `patient_id=eq.${patientId}` },
        (payload) => upsert(payload.new as Message)
      )
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [patientId])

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

  return (
    <div className="flex flex-col h-[calc(100vh-3.5rem)] max-w-2xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-4 bg-white border-b border-gray-200 shrink-0">
        <Link href={`/p/${kod}`} prefetch={false} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500">
          <ArrowLeft size={16} />
        </Link>
        <div className="w-9 h-9 rounded-full bg-navy-100 flex items-center justify-center shrink-0">
          <span className="text-navy-700 font-semibold text-sm">FT</span>
        </div>
        <div>
          <p className="text-sm font-semibold text-gray-900">Fizjoterapeuta</p>
          <p className="text-xs text-gray-400">Wiadomości</p>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3 bg-gray-50">
        {messages.length === 0 && (
          <div className="text-center py-12 text-gray-400 text-sm">
            Możesz napisać wiadomość do swojego fizjoterapeuty.
          </div>
        )}
        {messages.map((msg) => (
          <ChatBubble key={msg.id} msg={msg} mine={msg.sender_type === "patient"} />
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
        inset="px-4"
        placeholder="Napisz wiadomość..."
      />
    </div>
  )
}
