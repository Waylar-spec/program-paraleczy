"use client"

import { useState, useEffect, useRef } from "react"
import Link from "next/link"
import { ArrowLeft, Pencil, Trash2 } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { sendMessage, editMessage, deleteMessage } from "@/lib/actions/adherence"
import { MessageComposer, type ComposerHandle } from "@/components/chat/MessageComposer"
import { ChatBubble, type ChatMessage as Message } from "@/components/chat/ChatBubble"
import { toast } from "sonner"

interface Props {
  patientId: string
  practitionerId: string
  patientName: string
  initialMessages: Message[]
}

export function ChatWindow({ patientId, practitionerId, patientName, initialMessages }: Props) {
  const [messages, setMessages] = useState<Message[]>(initialMessages)
  const [text, setText] = useState("")
  const [sending, setSending] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [draftBeforeEdit, setDraftBeforeEdit] = useState("")
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const bottomRef = useRef<HTMLDivElement>(null)
  const composerRef = useRef<ComposerHandle>(null)

  // Przewijanie na dół tylko gdy przybywa wiadomości — nie przy edycji starej
  const count = messages.length
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [count])

  function upsert(msg: Message) {
    setMessages((prev) =>
      prev.some((m) => m.id === msg.id) ? prev.map((m) => (m.id === msg.id ? { ...m, ...msg } : m)) : [...prev, msg]
    )
  }

  // Supabase Realtime subscription
  useEffect(() => {
    const supabase = createClient()
    const channel = supabase
      .channel(`chat:${patientId}`)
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

    if (editingId) {
      try {
        upsert(await editMessage(editingId, trimmed))
        setEditingId(null)
        setText(draftBeforeEdit)
      } catch {
        toast.error("Nie udało się zapisać zmian")
      } finally {
        setSending(false)
        composerRef.current?.focus()
      }
      return
    }

    setText("")
    try {
      upsert(await sendMessage(patientId, trimmed))
    } catch {
      toast.error("Błąd wysyłania wiadomości")
      setText(trimmed)
    } finally {
      setSending(false)
      composerRef.current?.focus()
    }
  }

  function startEdit(msg: Message) {
    setConfirmDeleteId(null)
    if (!editingId) setDraftBeforeEdit(text) // nie gubimy rozpoczętej nowej wiadomości
    setEditingId(msg.id)
    setText(msg.content)
    composerRef.current?.focus()
  }

  function cancelEdit() {
    setEditingId(null)
    setText(draftBeforeEdit)
  }

  async function handleDelete(msg: Message) {
    if (confirmDeleteId !== msg.id) {
      setConfirmDeleteId(msg.id)
      setTimeout(() => setConfirmDeleteId((id) => (id === msg.id ? null : id)), 3000)
      return
    }
    setConfirmDeleteId(null)
    try {
      upsert(await deleteMessage(msg.id))
      if (editingId === msg.id) cancelEdit()
    } catch {
      toast.error("Nie udało się usunąć wiadomości")
    }
  }

  return (
    <div className="flex flex-col h-[calc(100vh-3.5rem)]">
      {/* Header */}
      <div className="flex items-center gap-3 px-6 py-4 bg-white border-b border-gray-200 shrink-0">
        <Link href="/komunikacja" prefetch={false} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500 transition-colors">
          <ArrowLeft size={16} />
        </Link>
        <div className="w-9 h-9 rounded-full bg-navy-100 flex items-center justify-center shrink-0">
          <span className="text-navy-700 font-semibold text-sm">
            {patientName.split(" ").map((n) => n[0]).join("").slice(0, 2)}
          </span>
        </div>
        <div>
          <p className="text-sm font-semibold text-gray-900">{patientName}</p>
          <p className="text-xs text-gray-400">Pacjent</p>
        </div>
        <Link
          href={`/pacjenci/${patientId}`}
          prefetch={false}
          className="ml-auto text-xs text-navy-600 hover:underline"
        >
          Profil pacjenta →
        </Link>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-6 py-4 space-y-3 bg-gray-50">
        {messages.length === 0 && (
          <div className="text-center py-12 text-gray-400 text-sm">
            Brak wiadomości. Napisz pierwszą wiadomość.
          </div>
        )}
        {messages.map((msg) => {
          const isMe = msg.sender_type === "practitioner"
          const confirming = confirmDeleteId === msg.id
          return (
            <ChatBubble
              key={msg.id}
              msg={msg}
              mine={isMe}
              highlighted={editingId === msg.id}
              actions={
                isMe ? (
                  <>
                    <button
                      onClick={() => startEdit(msg)}
                      title="Edytuj"
                      className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-200 hover:text-gray-700"
                    >
                      <Pencil size={13} />
                    </button>
                    <button
                      onClick={() => handleDelete(msg)}
                      title="Usuń"
                      className={`inline-flex items-center gap-1 p-1.5 rounded-lg text-xs font-medium ${
                        confirming ? "bg-red-50 text-red-600 px-2" : "text-gray-400 hover:bg-gray-200 hover:text-red-500"
                      }`}
                    >
                      <Trash2 size={13} />
                      {confirming && "Usunąć?"}
                    </button>
                  </>
                ) : undefined
              }
            />
          )
        })}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <MessageComposer
        ref={composerRef}
        value={text}
        onChange={setText}
        onSubmit={handleSend}
        disabled={sending}
        editing={editingId !== null}
        onCancelEdit={cancelEdit}
        toolbar
        placeholder={`Wiadomość do ${patientName.split(" ")[0]}...`}
      />
    </div>
  )
}
