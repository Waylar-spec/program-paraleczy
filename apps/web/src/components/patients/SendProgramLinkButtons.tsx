"use client"

import { useRef, useState } from "react"
import { Loader2, Mail, MessageSquare } from "lucide-react"
import { toast } from "sonner"
import { sendPatientProgramLink, type SendLinkResult } from "@/lib/actions/patient-notify"

type Channel = "email" | "sms"

interface Props {
  patientId: string
  email: string | null
  phone: string | null
}

interface LinkProps {
  email: string | null
  phone: string | null
  /** Co wysyłamy — do podpowiedzi, np. „link do programu” */
  what: string
  onSend: (channel: Channel) => Promise<SendLinkResult>
}

/**
 * Ikonki obok kodu dostępu: ponowna wysyłka linku do programu mailem / SMS-em.
 * Pierwsze kliknięcie pyta o potwierdzenie (SMS kosztuje), drugie wysyła —
 * ten sam wzorzec co przycisk „Archiwizuj”.
 */
export function SendProgramLinkButtons({ patientId, email, phone }: Props) {
  return (
    <SendLinkButtons
      email={email}
      phone={phone}
      what="link do programu"
      onSend={(channel) => sendPatientProgramLink(patientId, channel)}
    />
  )
}

/** Wspólne przyciski e-mail / SMS z potwierdzeniem — program i kwestionariusze. */
export function SendLinkButtons({ email, phone, what, onSend }: LinkProps) {
  const [confirming, setConfirming] = useState<Channel | null>(null)
  const [sending, setSending] = useState<Channel | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  async function handleClick(channel: Channel) {
    if (sending) return
    if (confirming !== channel) {
      setConfirming(channel)
      if (timer.current) clearTimeout(timer.current)
      timer.current = setTimeout(() => setConfirming(null), 3000)
      return
    }

    if (timer.current) clearTimeout(timer.current)
    setConfirming(null)
    setSending(channel)
    try {
      const res = await onSend(channel)
      if (res.ok) {
        toast.success(channel === "email" ? `Wysłano e-mail na ${res.to}` : `Wysłano SMS na ${res.to}`)
      } else {
        toast.error(res.error)
      }
    } catch {
      toast.error("Nie udało się wysłać — spróbuj ponownie")
    } finally {
      setSending(null)
    }
  }

  const buttons: { channel: Channel; icon: typeof Mail; target: string | null; label: string; missing: string }[] = [
    { channel: "email", icon: Mail, target: email, label: "e-mail", missing: "Brak adresu e-mail pacjenta" },
    { channel: "sms", icon: MessageSquare, target: phone, label: "SMS", missing: "Brak numeru telefonu pacjenta" },
  ]

  return (
    <>
      {buttons.map(({ channel, icon: Icon, target, label, missing }) => {
        const isConfirming = confirming === channel
        const isSending = sending === channel
        return (
          <button
            key={channel}
            onClick={() => handleClick(channel)}
            disabled={!target || sending !== null}
            title={target ? `Wyślij ${what} (${label}): ${target}` : missing}
            className={`inline-flex items-center gap-1 p-1.5 rounded-lg text-xs font-medium transition-colors disabled:opacity-40 disabled:hover:bg-transparent ${
              isConfirming
                ? "bg-navy-50 text-navy-600 hover:bg-navy-100 px-2"
                : "text-gray-400 hover:bg-gray-100"
            }`}
          >
            {isSending ? <Loader2 size={14} className="animate-spin" /> : <Icon size={14} />}
            {isConfirming && <span>Wyślij {label}?</span>}
          </button>
        )
      })}
    </>
  )
}
