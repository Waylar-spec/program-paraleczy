"use client"

import { useState, useEffect, useRef } from "react"
import Link from "next/link"
import { ArrowLeft, Pencil, Trash2 } from "lucide-react"
import { sendMessage, editMessage, deleteMessage, getMessages, markMessagesRead } from "@/lib/actions/adherence"
import { useLiveMessages } from "@/lib/hooks/useLiveMessages"
import { MessageComposer, type ComposerHandle } from "@/components/chat/MessageComposer"
import { ChatBubble, type ChatMessage as Message } from "@/components/chat/ChatBubble"
import { TherapistAvatar } from "@/components/chat/TherapistAvatar"
import { THERAPISTS, THERAPIST_IDS, type TherapistId } from "@/lib/therapist"
import { toast } from "sonner"

interface Props {
  patientId: string
  practitionerId?: string
  patientName: string
  initialMessages: Message[]
  /** W dymku czatu (ChatDock): wypełnia okienko, wiadomości dociąga sam, „wstecz” wraca do listy. */
  embedded?: boolean
  onBack?: () => void
}

export function ChatWindow({ patientId, patientName, initialMessages, embedded = false, onBack }: Props) {
  const [messages, setMessages] = useState<Message[]>(initialMessages)
  const [text, setText] = useState("")
  const [sending, setSending] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [draftBeforeEdit, setDraftBeforeEdit] = useState("")
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  // Odpisuje ta osoba, do której pacjent pisał ostatnio. Ręczny wybór trwa do jego kolejnej wiadomości.
  const lastFromPatient = messages.findLast((m) => m.sender_type === "patient")
  const [chosen, setChosen] = useState<{ who: TherapistId; after?: string } | null>(null)
  const replyAs = (chosen && chosen.after === lastFromPatient?.id ? chosen.who : lastFromPatient?.therapist ?? messages.at(-1)?.therapist) ?? "wojtek"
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

  // W dymku nie ma danych z serwera — pobieramy od razu po otwarciu
  useEffect(() => {
    if (!embedded) return
    let cancelled = false
    getMessages(patientId).then((list) => {
      if (cancelled) return
      setMessages(list)
      if (list.some((m) => m.sender_type === "patient" && !m.read_at)) markMessagesRead(patientId)
    })
    return () => { cancelled = true }
  }, [embedded, patientId])

  // Nowe wiadomości od pacjenta i zmiany — odpytywanie co 5 s (patrz useLiveMessages)
  useLiveMessages(
    () => getMessages(patientId),
    (list) => {
      setMessages(list)
      // Czat jest otwarty, więc to, co właśnie przyszło, jest przeczytane (licznik nieprzeczytanych)
      if (list.some((m) => m.sender_type === "patient" && !m.read_at)) markMessagesRead(patientId)
    }
  )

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
      upsert(await sendMessage(patientId, trimmed, replyAs))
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

  // „Wyświetlono” pod ostatnią własną wiadomością, gdy pacjent ją przeczytał
  const lastMineId = [...messages].reverse().find((m) => m.sender_type === "practitioner" && !m.deleted_at)?.id

  return (
    <div
      className={
        embedded
          ? "flex flex-col h-full min-h-0 bg-gray-50"
          : "flex flex-col bg-gray-50 fixed inset-x-0 top-14 bottom-[calc(var(--bar)+0.5rem)] z-40 max-md:overflow-hidden max-md:rounded-b-[24px] md:static md:z-auto md:h-[calc(100vh-3rem)]"
      }
    >
      {/* Header */}
      <div className={`flex items-center gap-3 bg-white border-b border-gray-200 shrink-0 ${embedded ? "px-3 py-2.5" : "px-4 md:px-6 py-3 md:py-4"}`}>
        {onBack ? (
          <button type="button" onClick={onBack} aria-label="Wróć do listy rozmów" className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500 transition-colors">
            <ArrowLeft size={16} />
          </button>
        ) : (
          <Link href="/komunikacja" prefetch={false} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500 transition-colors">
            <ArrowLeft size={16} />
          </Link>
        )}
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
          {embedded ? "Profil →" : "Profil pacjenta →"}
        </Link>
      </div>

      {/* Messages */}
      <div className={`flex-1 overflow-y-auto space-y-3 bg-gray-50 ${embedded ? "px-3 py-3" : "px-4 md:px-6 py-4"}`}>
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
              showRead={msg.id === lastMineId}
              person={
                <span className="mr-1.5 inline-flex items-center gap-1 align-bottom font-medium text-gray-700">
                  <TherapistAvatar who={msg.therapist ?? "wojtek"} size={18} />
                  {isMe ? THERAPISTS[msg.therapist ?? "wojtek"].short : THERAPISTS[msg.therapist ?? "wojtek"].to}
                </span>
              }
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

      {/* Kto odpisuje: odpowiedź trafia do rozmowy pacjenta z tą osobą */}
      {editingId === null && (
        <div role="radiogroup" aria-label="Odpisuje" className={`flex shrink-0 items-center gap-1.5 border-t border-gray-200 bg-white pt-2.5 ${embedded ? "px-3" : "px-6"}`}>
          <span className="mr-1 text-sm text-gray-600">Odpisuje</span>
          {THERAPIST_IDS.map((id) => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={replyAs === id}
              onClick={() => setChosen({ who: id, after: lastFromPatient?.id })}
              className={`flex items-center gap-1.5 rounded-full py-1 pl-1 pr-3 text-sm font-medium transition-colors ${
                replyAs === id ? "bg-navy-50 text-navy-700 ring-1 ring-navy-300" : "text-gray-600 hover:bg-gray-100"
              }`}
            >
              <TherapistAvatar who={id} size={24} />
              {THERAPISTS[id].short}
            </button>
          ))}
        </div>
      )}

      {/* Input */}
      <MessageComposer
        ref={composerRef}
        value={text}
        onChange={setText}
        onSubmit={handleSend}
        disabled={sending}
        editing={editingId !== null}
        onCancelEdit={cancelEdit}
        toolbar={!embedded}
        divider={editingId !== null}
        inset={embedded ? "px-3" : undefined}
        placeholder={`Wiadomość do ${patientName.split(" ")[0]}...`}
      />
    </div>
  )
}
