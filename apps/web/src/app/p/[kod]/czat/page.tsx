import { notFound } from "next/navigation"
import { getPatientByCode } from "@/lib/actions/patient-portal"
import { getPatientMessages } from "@/lib/actions/patient-chat"
import { PatientChatPicker } from "@/components/patient/PatientChatPicker"
import { PatientChatWindow } from "@/components/patient/PatientChatWindow"
import { isTherapistId } from "@/lib/therapist"

export default async function PatientChatPage({ params, searchParams }: {
  params: Promise<{ kod: string }>
  searchParams: Promise<{ do?: string }>
}) {
  const { kod } = await params
  const { do: who } = await searchParams
  const patient = await getPatientByCode(kod)
  if (!patient) notFound()

  if (isTherapistId(who)) {
    return <PatientChatWindow key={who} who={who} kod={kod} initialMessages={await getPatientMessages(kod, who)} />
  }

  const [wojtek, asia] = await Promise.all([getPatientMessages(kod, "wojtek"), getPatientMessages(kod, "asia")])
  type List = typeof wojtek
  const last = (l: List) => {
    const m = l.findLast((x) => !x.deleted_at)
    return m ? `${m.sender_type === "patient" ? "Ty: " : ""}${m.content.replace(/\*\*/g, "")}` : null
  }
  const unread = (l: List) => l.filter((m) => m.sender_type === "practitioner" && !m.read_at && !m.deleted_at).length
  return (
    <PatientChatPicker
      kod={kod}
      last={{ wojtek: last(wojtek), asia: last(asia) }}
      unread={{ wojtek: unread(wojtek), asia: unread(asia) }}
    />
  )
}
