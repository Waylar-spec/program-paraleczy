"use client"

import { CARD, LIST_CARD } from "@/components/patient/card"
import { useState } from "react"
import { useRouter } from "next/navigation"
import { submitSurveyResponse } from "@/lib/actions/surveys"
import type { SurveyQuestion } from "@/lib/actions/surveys"

interface Props {
  assignmentId: string
  questions: SurveyQuestion[]
  kod: string
}

export function SurveyForm({ assignmentId, questions, kod }: Props) {
  const router = useRouter()
  const [answers, setAnswers] = useState<Record<string, unknown>>({})
  const [submitting, setSubmitting] = useState(false)
  const [done, setDone] = useState(false)

  function setAnswer(questionId: string, value: unknown) {
    setAnswers((prev) => ({ ...prev, [questionId]: value }))
  }

  // Pytania otwarte (tekst) są opcjonalne — nie blokują wysłania.
  const allAnswered = questions.every((q) => q.type === "text" || (answers[q.id] !== undefined && answers[q.id] !== ""))

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!allAnswered) return
    setSubmitting(true)
    try {
      await submitSurveyResponse(kod, assignmentId, answers)
      setDone(true)
    } catch {
      alert("Nie udało się wysłać odpowiedzi. Spróbuj ponownie.")
    } finally {
      setSubmitting(false)
    }
  }

  if (done) {
    return (
      <div className={`space-y-5 ${CARD}`}>
        <div>
          <h2 className="text-[24px] font-semibold text-gray-900">Kwestionariusz wysłany</h2>
          <p className="text-[16px] text-gray-600 mt-1.5">
            Twoje odpowiedzi zostały zapisane. Dziękujemy!
          </p>
        </div>
        <button
          onClick={() => router.push(`/p/${kod}`)}
          className="inline-flex h-12 items-center rounded-full bg-navy-500 px-7 text-[16px] font-semibold text-white hover:bg-navy-600 transition-colors"
        >
          Wróć na start
        </button>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className={LIST_CARD}>
        {questions.map((q, idx) => (
          <QuestionCard
            key={q.id}
            question={q}
            index={idx}
            value={answers[q.id]}
            onChange={(val) => setAnswer(q.id, val)}
          />
        ))}
      </div>

      <div className="pt-2 pb-6">
        <button
          type="submit"
          disabled={submitting || !allAnswered}
          className="w-full h-14 rounded-full bg-navy-500 hover:bg-navy-600 disabled:opacity-40 text-[17px] text-white font-semibold transition-colors"
        >
          {submitting ? "Wysyłanie..." : "Wyślij kwestionariusz"}
        </button>
        {!allAnswered && (
          <p className="text-[15px] text-center text-gray-600 mt-2.5">
            Odpowiedz na wszystkie pytania przed wysłaniem
          </p>
        )}
      </div>
    </form>
  )
}

function QuestionCard({
  question,
  index,
  value,
  onChange,
}: {
  question: SurveyQuestion
  index: number
  value: unknown
  onChange: (val: unknown) => void
}) {
  return (
    <div className="py-6 space-y-4">
      <p className="text-[17px] font-medium leading-[24px] text-gray-900">
        <span className="text-navy-600 mr-1.5">{index + 1}.</span>
        {question.question}
      </p>

      {question.type === "scale" && (
        <ScaleInput
          min={question.min_value ?? 0}
          max={question.max_value ?? 10}
          minLabel={question.min_label}
          maxLabel={question.max_label}
          value={value as number | undefined}
          onChange={onChange}
        />
      )}

      {question.type === "multiple_choice" && question.options && (
        <MultipleChoiceInput
          options={question.options}
          value={value as number | undefined}
          onChange={onChange}
          minValue={question.min_value ?? 0}
        />
      )}

      {question.type === "yesno" && (
        <YesNoInput
          value={value as boolean | undefined}
          onChange={onChange}
        />
      )}

      {question.type === "text" && (
        <textarea
          value={(value as string) ?? ""}
          onChange={(e) => onChange(e.target.value)}
          rows={3}
          placeholder="Twoja odpowiedź..."
          className="w-full px-4 py-3 text-[16px] border border-gray-300 rounded-[14px] focus:outline-none focus:ring-2 focus:ring-navy-300 resize-none"
        />
      )}
    </div>
  )
}

function ScaleInput({
  min,
  max,
  minLabel,
  maxLabel,
  value,
  onChange,
}: {
  min: number
  max: number
  minLabel: string | null
  maxLabel: string | null
  value: number | undefined
  onChange: (val: number) => void
}) {
  const steps = Array.from({ length: max - min + 1 }, (_, i) => min + i)

  return (
    <div className="space-y-2">
      <div className="flex gap-1.5 flex-wrap">
        {steps.map((step) => (
          <button
            key={step}
            type="button"
            onClick={() => onChange(step)}
            className={`w-11 h-11 rounded-full text-[16px] font-semibold border transition-all ${
              value === step
                ? "border-navy-500 bg-navy-500 text-white"
                : "border-gray-300 text-gray-900 hover:border-navy-500 hover:bg-navy-50"
            }`}
          >
            {step}
          </button>
        ))}
      </div>
      {(minLabel || maxLabel) && (
        <div className="flex justify-between text-[15px] text-gray-600">
          {minLabel && <span>{minLabel}</span>}
          {maxLabel && <span>{maxLabel}</span>}
        </div>
      )}
    </div>
  )
}

function MultipleChoiceInput({
  options,
  value,
  onChange,
  minValue,
}: {
  options: string[]
  value: number | undefined
  onChange: (val: number) => void
  minValue: number
}) {
  return (
    <div className="space-y-2">
      {options.map((opt, idx) => {
        const score = minValue + idx
        const selected = value === score
        return (
          <label
            key={idx}
            className={`flex items-start gap-3 px-4 py-3.5 rounded-[16px] border cursor-pointer transition-colors ${
              selected
                ? "border-navy-500 bg-navy-50"
                : "border-gray-200 hover:border-gray-300"
            }`}
          >
            <input
              type="radio"
              name={`q-${opt}`}
              checked={selected}
              onChange={() => onChange(score)}
              className="mt-0.5 accent-navy-500 shrink-0"
            />
            <div className="flex-1 min-w-0">
              <span className={`text-[16px] leading-[23px] ${selected ? "text-navy-700 font-medium" : "text-gray-700"}`}>
                {opt}
              </span>
              <span className="ml-2 text-[14px] text-gray-500">({score} pkt)</span>
            </div>
          </label>
        )
      })}
    </div>
  )
}

function YesNoInput({
  value,
  onChange,
}: {
  value: boolean | undefined
  onChange: (val: boolean) => void
}) {
  return (
    <div className="flex gap-3">
      {[
        { label: "Tak", val: true },
        { label: "Nie", val: false },
      ].map(({ label, val }) => (
        <button
          key={label}
          type="button"
          onClick={() => onChange(val)}
          className={`flex-1 h-12 rounded-full text-[16px] font-semibold border transition-all ${
            value === val
              ? "border-navy-500 bg-navy-500 text-white"
              : "border-gray-300 text-gray-900 hover:bg-gray-50"
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  )
}
