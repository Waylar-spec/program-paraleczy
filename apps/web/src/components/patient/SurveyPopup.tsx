"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { X } from "lucide-react"

type PendingSurvey = {
  id: string
  surveyName: string
  programName: string
  schedule: string
}

interface Props {
  pending: PendingSurvey[]
  kod: string
}

const STORAGE_KEY = "survey_popup_dismissed"

export function SurveyPopup({ pending, kod }: Props) {
  const [visible, setVisible] = useState(false)
  const [current, setCurrent] = useState<PendingSurvey | null>(null)

  useEffect(() => {
    if (!pending.length) return
    const dismissed = sessionStorage.getItem(STORAGE_KEY)
    const dismissed_ids: string[] = dismissed ? JSON.parse(dismissed) : []
    const first = pending.find((s) => !dismissed_ids.includes(s.id))
    if (first) {
      setCurrent(first)
      // small delay so the page renders first
      const t = setTimeout(() => setVisible(true), 600)
      return () => clearTimeout(t)
    }
  }, [pending])

  function dismiss() {
    if (!current) return
    const dismissed = sessionStorage.getItem(STORAGE_KEY)
    const ids: string[] = dismissed ? JSON.parse(dismissed) : []
    ids.push(current.id)
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(ids))
    setVisible(false)
  }

  if (!visible || !current) return null

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-gray-900/50 sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-labelledby="survey-popup-title">
      <div className="w-full rounded-t-[28px] bg-white px-6 pb-7 pt-6 sm:max-w-md sm:rounded-[28px]">
        <div className="flex items-start gap-3">
          <h2 id="survey-popup-title" className="min-w-0 flex-1 text-[24px] font-semibold leading-[1.15] text-gray-900">{current.surveyName}</h2>
          <button type="button" onClick={dismiss} aria-label="Zamknij" className="-mr-1.5 -mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-gray-600 hover:bg-gray-100">
            <X size={20} />
          </button>
        </div>
        <p className="mt-2 text-[16px] leading-[24px] text-gray-600">
          Fizjoterapeuta prosi o wypełnienie tego kwestionariusza. Dotyczy programu {current.programName}.
        </p>
        <Link
          href={`/p/${kod}/kwestionariusze/${current.id}`}
          prefetch={false}
          className="mt-6 flex h-14 items-center justify-center rounded-full bg-navy-500 text-[17px] font-semibold text-white transition-colors hover:bg-navy-600"
        >
          Wypełnij teraz
        </Link>
        <button type="button" onClick={dismiss} className="mt-1.5 h-12 w-full rounded-full text-[16px] font-medium text-gray-700 hover:bg-gray-50">
          Przypomnij później
        </button>
      </div>
    </div>
  )
}
