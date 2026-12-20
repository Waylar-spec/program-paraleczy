import { AlertTriangle, Flag, MessageSquareQuote } from "lucide-react"
import type { PatientFeedback } from "@/lib/feedback-queries"
import { DIFFICULTY_LEVELS, EXERCISE_FLAGS, difficultyLabel, feelingLabel, flagLabel, type FeedbackAlertSeverity } from "@/lib/feedback"
import { DifficultyTrendChart } from "./DifficultyTrendChart"

function formatDate(d: string) {
  return new Date(`${d}T12:00:00`).toLocaleDateString("pl-PL", { day: "numeric", month: "short" })
}

const SEVERITY_STYLE: Record<FeedbackAlertSeverity, string> = {
  high: "bg-red-50 text-red-700 border-red-100",
  medium: "bg-amber-50 text-amber-800 border-amber-100",
  low: "bg-gray-50 text-gray-700 border-gray-100",
}

const FLAG_CHIP: Record<string, string> = {
  painful: "bg-red-50 text-red-700",
  too_hard: "bg-amber-50 text-amber-800",
  too_easy: "bg-sky-50 text-sky-700",
  unclear: "bg-violet-50 text-violet-700",
}

/** Prezentacja informacji zwrotnej pacjenta (bez pobierania danych). */
export function PatientFeedbackView({ data }: { data: PatientFeedback }) {
  const { sessions, flaggedExercises, comments, alerts } = data
  // Alerty komentarzy dublowałyby listę komentarzy poniżej.
  const visibleAlerts = alerts.filter((a) => a.type !== "patient_comment")

  if (!sessions.length && !flaggedExercises.length) {
    return (
      <div className="text-center py-8 text-gray-400">
        <p className="text-sm">Brak informacji zwrotnej z ostatnich 90 dni</p>
        <p className="text-xs mt-1">Pojawi się, gdy pacjent oceni trening albo zgłosi ćwiczenie</p>
      </div>
    )
  }

  const last = sessions.slice(-5)
  const avg = last.length ? Math.round((last.reduce((s, x) => s + x.difficulty, 0) / last.length) * 10) / 10 : null
  const latest = sessions[sessions.length - 1]

  return (
    <div className="space-y-5">
      {visibleAlerts.length > 0 && (
        <ul className="space-y-1.5">
          {visibleAlerts.map((a, i) => (
            <li key={`${a.type}-${a.exerciseId ?? ""}-${i}`} className={`flex items-start gap-2 text-sm border rounded-lg px-3 py-2 ${SEVERITY_STYLE[a.severity]}`}>
              <AlertTriangle size={15} className="mt-0.5 shrink-0" />
              <span>{a.message}</span>
            </li>
          ))}
        </ul>
      )}

      {/* Trudność */}
      {sessions.length > 0 && (
        <div>
          <div className="flex items-baseline justify-between mb-2">
            <h3 className="text-sm font-medium text-gray-900">Trudność sesji</h3>
            <p className="text-xs text-gray-500">
              {avg !== null && (
                <>
                  Średnio (ost. {last.length}): <span className="font-semibold text-gray-900">{avg.toLocaleString("pl-PL")}/5</span>
                </>
              )}
              {latest && (
                <>
                  {" · "}Ostatnio: <span className="font-semibold text-gray-900">{difficultyLabel(latest.difficulty)}</span>
                  {feelingLabel(latest.feeling) && <> ({feelingLabel(latest.feeling)!.toLowerCase()})</>}
                </>
              )}
            </p>
          </div>
          <DifficultyTrendChart
            data={sessions.map((s) => ({ date: s.date, difficulty: s.difficulty, feeling: s.feeling, programName: s.programName }))}
          />
          <p className="text-[11px] text-gray-400 mt-1">
            Skala: {DIFFICULTY_LEVELS.map((d) => `${d.value} ${d.label}`).join(" · ")}. Zielony pas — strefa docelowa.
          </p>
        </div>
      )}

      {/* Zgłoszone ćwiczenia */}
      {flaggedExercises.length > 0 && (
        <div>
          <h3 className="text-sm font-medium text-gray-900 mb-2 flex items-center gap-1.5">
            <Flag size={14} className="text-gray-400" />
            Zgłoszone ćwiczenia
          </h3>
          <ul className="divide-y divide-gray-100 border border-gray-100 rounded-lg">
            {flaggedExercises.slice(0, 8).map((ex) => (
              <li key={ex.key} className="px-3 py-2.5">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm text-gray-900 truncate">{ex.exerciseName}</span>
                  <span className="text-xs text-gray-400 shrink-0">ost. {formatDate(ex.lastDate)}</span>
                </div>
                <div className="flex flex-wrap gap-1.5 mt-1.5">
                  {EXERCISE_FLAGS.filter((f) => ex.counts[f.value] > 0).map((f) => (
                    <span key={f.value} className={`text-xs font-medium px-2 py-0.5 rounded-full ${FLAG_CHIP[f.value]}`}>
                      {f.label} ×{ex.counts[f.value]}
                    </span>
                  ))}
                </div>
                {ex.notes.slice(0, 2).map((n, i) => (
                  <p key={i} className="text-xs text-gray-500 mt-1">
                    {formatDate(n.date)}, {flagLabel(n.flag).toLowerCase()}: „{n.note}”
                  </p>
                ))}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Komentarze */}
      {comments.length > 0 && (
        <div>
          <h3 className="text-sm font-medium text-gray-900 mb-2 flex items-center gap-1.5">
            <MessageSquareQuote size={14} className="text-gray-400" />
            Komentarze pacjenta
          </h3>
          <ul className="space-y-2">
            {comments.slice(0, 5).map((c) => (
              <li key={c.id} className="bg-gray-50 rounded-lg px-3 py-2">
                <p className="text-sm text-gray-800 whitespace-pre-line">{c.comment}</p>
                <p className="text-[11px] text-gray-400 mt-1">
                  {formatDate(c.date)}
                  {c.programName ? ` · ${c.programName}` : ""} · trudność: {difficultyLabel(c.difficulty).toLowerCase()}
                </p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
