import Link from "next/link"
import { TherapistAvatar } from "@/components/chat/TherapistAvatar"
import { THERAPISTS, THERAPIST_IDS, type TherapistId } from "@/lib/therapist"
import { LIST_CARD } from "./card"

/** Zakładka „Czat”: do kogo chcesz napisać. */
export function PatientChatPicker({ kod, last, unread }: {
  kod: string
  /** Ostatnia wiadomość w każdej rozmowie. */
  last: Record<TherapistId, string | null>
  unread: Record<TherapistId, number>
}) {
  return (
    <div className="mx-auto max-w-2xl px-5 pb-10 pt-8 lg:pt-12">
      <h1 className="text-[32px] font-semibold leading-[1.08] text-gray-900 lg:text-[40px]">Do kogo chcesz napisać?</h1>
      <ul className={`mt-6 divide-y divide-gray-200 ${LIST_CARD}`}>
        {THERAPIST_IDS.map((id) => (
          <li key={id}>
            <Link href={`/p/${kod}/czat?do=${id}`} prefetch={false} className="flex items-center gap-4 py-4">
              <TherapistAvatar who={id} size={60} />
              <span className="min-w-0 flex-1">
                <span className="block text-[17px] font-semibold text-gray-900">{THERAPISTS[id].name}</span>
                <span className={`mt-0.5 block truncate text-[15px] ${unread[id] ? "font-medium text-gray-900" : "text-gray-600"}`}>
                  {last[id] ?? THERAPISTS[id].role}
                </span>
              </span>
              {unread[id] > 0 ? (
                <span aria-label={`nowe wiadomości: ${unread[id]}`} className="flex h-6 min-w-6 items-center justify-center rounded-full bg-navy-500 px-2 text-[13px] font-semibold text-white">
                  {unread[id]}
                </span>
              ) : null}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
