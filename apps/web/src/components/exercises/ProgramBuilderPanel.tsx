"use client"

import { useState, useEffect, useMemo, useRef } from "react"
import { useRouter } from "next/navigation"
import { createPortal } from "react-dom"
import {
  X, Trash2, Dumbbell, ChevronDown, ChevronUp, Send, FileText, ExternalLink,
  BookOpen, Search, Plus, ClipboardList, ArrowLeft, Save, Printer, Eye,
  UserPlus, Loader2, Pencil, ShoppingCart, AlertTriangle,
} from "lucide-react"
import { useProgramBuilder, type BuilderExercise } from "@/store/programBuilder"
import { createTemplate, addExerciseToTemplate, addSurveyToTemplate, addSupplementToTemplate } from "@/lib/actions/templates"
import { createQuickProgram } from "@/lib/actions/patient-programs"
import { assignSurveyToProgram, getSurveys, type Survey, type SurveySchedule } from "@/lib/actions/surveys"
import { getPatientsList, createPatient, findPatientByEmail } from "@/lib/actions/patients"
import { getEducationalContent } from "@/lib/actions/education"
import { getSupplements, type Supplement } from "@/lib/actions/supplements"
import { itemMinutes, timeLabel } from "@/lib/workout-time"
import { plural, restSecondsOf, type TimedItem } from "@/components/patient/session/model"
import { toast } from "sonner"

type Patient = { id: string; first_name: string; last_name: string }
type ContentItem = { id: string; name: string; type: string; file_url: string | null; external_url: string | null; body_part: string | null }

const timedOf = (ex: BuilderExercise): TimedItem => ({
  sets: ex.sets, reps: ex.reps, duration_seconds: ex.durationSeconds, rest_seconds: ex.restSeconds, notes: ex.notes || null, exercises: ex.timing,
})

// ── Mini card inside builder ──────────────────────────────────────────────────

const paramInput = "w-full min-w-0 h-11 sm:h-6 px-3 sm:px-1.5 text-sm sm:text-xs border border-gray-200 rounded-xl sm:rounded focus:outline-none focus:ring-2 focus:ring-navy-300"

/** Pole liczbowe, które można wyczyścić i wpisać od nowa; pusta wartość wymaganego pola wraca po wyjściu. */
function NumberField({ label, value, min = 1, required = false, placeholder = "—", onChange }: {
  label: string
  value: number | null
  min?: number
  required?: boolean
  placeholder?: string
  onChange: (value: number | null) => void
}) {
  const [draft, setDraft] = useState<string | null>(null)
  return (
    <label className="block min-w-0">
      <span className="mb-0.5 block text-sm sm:text-xs text-gray-500">{label}</span>
      <input
        type="number" inputMode="numeric" min={min} placeholder={placeholder}
        value={draft ?? value ?? ""}
        onFocus={(e) => e.target.select()}
        onChange={(e) => {
          const text = e.target.value
          setDraft(text)
          if (text === "") { if (!required) onChange(null) }
          else if (Number(text) >= min) onChange(Number(text))
        }}
        onBlur={() => setDraft(null)}
        className={paramInput}
      />
    </label>
  )
}

/** Telefon: wiersz ze zdjęciem po lewej i widocznym „Usuń”. Komputer: kafelek. */
function BuilderCard({ item, onPreview }: { item: BuilderExercise; onPreview: (item: BuilderExercise) => void }) {
  const { removeExercise, updateExercise } = useProgramBuilder()
  const [expanded, setExpanded] = useState(false)

  const mediaSrc = item.thumbnailUrl ?? item.animatedGifUrl
  const minutes = itemMinutes(timedOf(item))
  const Chevron = expanded ? ChevronUp : ChevronDown

  return (
    <div className="relative bg-white rounded-[20px] border border-gray-200 overflow-hidden group/card">
      <div className="flex items-center sm:block">
        <button
          type="button"
          onClick={() => onPreview(item)}
          aria-label={`Podgląd: ${item.name}`}
          className="relative ml-2 my-2 size-16 shrink-0 overflow-hidden rounded-xl bg-gray-100 sm:m-0 sm:block sm:h-auto sm:w-full sm:aspect-[4/3] sm:rounded-none"
        >
          {mediaSrc ? (
            <img src={mediaSrc} alt="" className="w-full h-full object-cover sm:object-contain" />
          ) : (
            <span className="w-full h-full flex items-center justify-center">
              <Dumbbell size={20} className="text-gray-300" />
            </span>
          )}
          <span className="absolute top-2 right-2 hidden size-6 items-center justify-center rounded-full bg-white/90 text-gray-500 opacity-0 shadow-sm transition-opacity group-hover/card:opacity-100 sm:flex">
            <Eye size={11} />
          </span>
        </button>

        {/* Kliknięcie w nazwę rozwija serie, powtórzenia, przerwę i notatkę */}
        <button
          type="button"
          onClick={() => setExpanded(!expanded)}
          aria-expanded={expanded}
          className="block min-w-0 flex-1 px-3 py-2 text-left sm:w-full sm:p-2"
        >
          <span className="line-clamp-2 text-[15px] font-medium leading-tight text-gray-900 sm:text-xs">{item.name}</span>
          <span className="mt-1 flex items-center justify-between gap-1">
            <span className="min-w-0 truncate text-sm sm:text-xs text-gray-600">
              {minutes && `${minutes} min, `}
              {item.sets} {plural(item.sets, "seria", "serie", "serii")}
              {item.reps ? `, ${item.reps} powt.` : ""}
              {item.durationSeconds ? `, ${item.durationSeconds}s` : ""}
            </span>
            <Chevron size={14} className="shrink-0 text-gray-400" />
          </span>
        </button>

        <button
          type="button"
          onClick={() => removeExercise(item.itemId)}
          aria-label={`Usuń: ${item.name}`}
          className="mr-1 flex size-11 shrink-0 items-center justify-center rounded-full text-gray-400 transition-all hover:bg-red-50 hover:text-red-500 sm:absolute sm:left-2 sm:top-2 sm:z-10 sm:mr-0 sm:size-6 sm:bg-white/90 sm:text-gray-500 sm:opacity-0 sm:shadow-sm sm:focus-visible:opacity-100 sm:group-hover/card:opacity-100 sm:[@media(hover:none)]:size-9 sm:[@media(hover:none)]:opacity-100"
        >
          <X className="size-[18px] sm:size-3" />
        </button>
      </div>

      {expanded && (
        <div className="grid grid-cols-2 gap-3 border-t border-gray-100 p-3 sm:gap-1.5 sm:p-2">
          <NumberField label="Serie" value={item.sets} required onChange={(v) => updateExercise(item.itemId, { sets: v ?? 1 })} />
          <NumberField label="Powt." value={item.reps} onChange={(reps) => updateExercise(item.itemId, { reps })} />
          <NumberField label="Czas (s)" value={item.durationSeconds} onChange={(durationSeconds) => updateExercise(item.itemId, { durationSeconds })} />
          <NumberField
            label="Przerwa (s)" value={item.restSeconds} min={0}
            placeholder={String(restSecondsOf({ ...timedOf(item), rest_seconds: null }))}
            onChange={(restSeconds) => updateExercise(item.itemId, { restSeconds })}
          />
          <label className="col-span-2 block min-w-0">
            <span className="mb-0.5 block text-sm sm:text-xs text-gray-500">Notatka dla pacjenta</span>
            <input
              type="text" value={item.notes}
              onChange={(e) => updateExercise(item.itemId, { notes: e.target.value })}
              className={paramInput}
              placeholder="np. Wykonuj powoli, trzymaj 3s"
            />
          </label>
        </div>
      )}
    </div>
  )
}

// ── GIF preview modal ─────────────────────────────────────────────────────────

function ExercisePreviewModal({ item, onClose }: { item: BuilderExercise; onClose: () => void }) {
  const isVideo = item.animatedGifUrl?.endsWith(".mp4") || item.animatedGifUrl?.endsWith(".webm")
  return (
    <div
      className="fixed inset-0 z-[70] bg-black/70 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl overflow-hidden w-full max-w-sm shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative bg-black aspect-video">
          {isVideo ? (
            <video
              src={item.animatedGifUrl!}
              className="w-full h-full object-contain"
              autoPlay loop controls playsInline
            />
          ) : item.animatedGifUrl ? (
            <img src={item.animatedGifUrl} alt={item.name} className="w-full h-full object-contain" />
          ) : item.thumbnailUrl ? (
            <img src={item.thumbnailUrl} alt={item.name} className="w-full h-full object-contain" />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <Dumbbell size={40} className="text-gray-600" />
            </div>
          )}
          <button
            onClick={onClose}
            className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/50 hover:bg-black/70 flex items-center justify-center transition-colors"
          >
            <X size={15} className="text-white" />
          </button>
        </div>
        <div className="p-4">
          <p className="font-semibold text-gray-900">{item.name}</p>
          <p className="text-sm text-gray-500 mt-1">
            {item.sets} {item.sets === 1 ? "seria" : item.sets < 5 ? "serie" : "serii"}
            {item.reps ? `, ${item.reps} powt.` : ""}
            {item.durationSeconds ? `, ${item.durationSeconds}s` : ""}
            {item.notes && <span className="block text-sm sm:text-xs text-gray-400 mt-1 italic">„{item.notes}”</span>}
          </p>
        </div>
      </div>
    </div>
  )
}

// ── Main panel ────────────────────────────────────────────────────────────────

export function ProgramBuilderPanel() {
  const router = useRouter()
  const {
    isOpen, close,
    exercises, contentItems, addContent, removeContent, hasContent,
    surveyItems, addSurvey, removeSurvey, hasSurvey,
    supplementItems, addSupplement, removeSupplement, hasSupplement,
    programName, setProgramName, clearAll,
  } = useProgramBuilder()

  const [saving, setSaving] = useState(false)
  const [view, setView] = useState<"editor" | "assign">("editor")
  const [previewItem, setPreviewItem] = useState<BuilderExercise | null>(null)

  // Patients
  const [patients, setPatients] = useState<Patient[]>([])
  const [selectedPatient, setSelectedPatient] = useState("")
  const [patientSearch, setPatientSearch] = useState("")
  const [patientDropOpen, setPatientDropOpen] = useState(false)

  // New patient inline form
  const [showNewPatient, setShowNewPatient] = useState(false)
  const [newFirst, setNewFirst] = useState("")
  const [newLast, setNewLast] = useState("")
  const [newEmail, setNewEmail] = useState("")
  const [emailDuplicate, setEmailDuplicate] = useState<{ id: string; first_name: string; last_name: string } | null>(null)
  const emailCheckTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [creatingPatient, setCreatingPatient] = useState(false)

  // Date / duration
  const [startDate, setStartDate] = useState(new Date().toISOString().split("T")[0])
  const [durationWeeks, setDurationWeeks] = useState("4")
  const [saveAsTemplate, setSaveAsTemplate] = useState(false)

  // Content picker
  const [allContent, setAllContent] = useState<ContentItem[]>([])
  const [contentPickerOpen, setContentPickerOpen] = useState(false)
  const [contentSearch, setContentSearch] = useState("")

  // Survey picker
  const [allSurveys, setAllSurveys] = useState<Survey[]>([])
  const [surveyPickerOpen, setSurveyPickerOpen] = useState(false)
  const [surveySearch, setSurveySearch] = useState("")
  const [surveySchedules, setSurveySchedules] = useState<Record<string, string>>({})

  // Supplement picker
  const [allSupplements, setAllSupplements] = useState<Supplement[]>([])
  const [suppPickerOpen, setSuppPickerOpen] = useState(false)
  const [suppSearch, setSuppSearch] = useState("")

  // Exercise list in assign view
  const [showExerciseList, setShowExerciseList] = useState(false)

  const filteredContent = useMemo(() => {
    const q = contentSearch.toLowerCase()
    return q ? allContent.filter((c) => c.name.toLowerCase().includes(q) || c.body_part?.toLowerCase().includes(q)) : allContent
  }, [allContent, contentSearch])

  const filteredSurveys = useMemo(() => {
    const q = surveySearch.toLowerCase()
    return q ? allSurveys.filter((s) => s.name.toLowerCase().includes(q)) : allSurveys
  }, [allSurveys, surveySearch])

  const filteredSupplements = useMemo(() => {
    const q = suppSearch.toLowerCase()
    return q ? allSupplements.filter((s) => s.name.toLowerCase().includes(q) || (s.product_type ?? "").toLowerCase().includes(q)) : allSupplements
  }, [allSupplements, suppSearch])

  const filteredPatients = useMemo(() => {
    const q = patientSearch.toLowerCase()
    return q ? patients.filter((p) => `${p.first_name} ${p.last_name}`.toLowerCase().includes(q)) : patients
  }, [patients, patientSearch])

  function calcEndDate(start: string, weeks: string): string | undefined {
    if (!weeks || weeks === "0") return undefined
    const d = new Date(start)
    d.setDate(d.getDate() + Number(weeks) * 7)
    return d.toISOString().split("T")[0]
  }

  function endDateLabel(start: string, weeks: string): string {
    const end = calcEndDate(start, weeks)
    if (!end) return ""
    return new Date(end).toLocaleDateString("pl-PL", { day: "numeric", month: "short" })
  }

  useEffect(() => {
    if (isOpen) {
      if (patients.length === 0) getPatientsList().then(setPatients)
      if (allContent.length === 0) getEducationalContent().then((data) => setAllContent(data as ContentItem[]))
      if (allSurveys.length === 0) getSurveys().then(setAllSurveys)
      if (allSupplements.length === 0) getSupplements().then(setAllSupplements)
    }
  }, [isOpen])

  // Strona pod edytorem nie przewija się razem z nim
  useEffect(() => {
    if (!isOpen) return
    const root = document.documentElement
    const before = root.style.overflow
    root.style.overflow = "hidden"
    return () => { root.style.overflow = before }
  }, [isOpen])

  if (!isOpen) return null

  // Na dotyku klawiatura zasłoniłaby listę od razu po otwarciu
  const isTouch = window.matchMedia("(pointer: coarse)").matches

  const time = timeLabel(exercises.map(timedOf))
  const extras = [
    contentItems.length > 0 && `, ${contentItems.length} ${plural(contentItems.length, "materiał", "materiały", "materiałów")}`,
    surveyItems.length > 0 && `, ${surveyItems.length} ${plural(surveyItems.length, "kwestionariusz", "kwestionariusze", "kwestionariuszy")}`,
    supplementItems.length > 0 && `, ${supplementItems.length} ${plural(supplementItems.length, "suplement", "suplementy", "suplementów")}`,
  ].filter(Boolean).join("")
  const hasItems = exercises.length > 0 || contentItems.length > 0 || surveyItems.length > 0 || supplementItems.length > 0
  const selectedPatientObj = patients.find((p) => p.id === selectedPatient)

  async function handleAssign() {
    if (!exercises.length || !selectedPatient) return
    setSaving(true)
    try {
      const program = await createQuickProgram({
        patientId: selectedPatient,
        name: programName,
        startDate,
        endDate: calcEndDate(startDate, durationWeeks),
        saveAsTemplate,
        contentIds: contentItems.map((c) => c.contentId),
        supplementIds: supplementItems.map((s) => s.supplementId),
        exercises: exercises.map((ex, i) => ({
          exerciseId: ex.exerciseId,
          order: i + 1,
          sets: ex.sets,
          reps: ex.reps,
          durationSeconds: ex.durationSeconds,
          restSeconds: ex.restSeconds,
          notes: ex.notes,
        })),
      })
      for (const s of surveyItems) {
        await assignSurveyToProgram(program.id, s.surveyId, s.schedule as SurveySchedule)
      }
      toast.success(`Program wysłany do ${selectedPatientObj?.first_name} ${selectedPatientObj?.last_name}`)
      clearAll()
      close()
      router.push(`/pacjenci/${selectedPatient}`)
    } catch {
      toast.error("Nie udało się przypisać programu")
    } finally {
      setSaving(false)
    }
  }

  function handleClear() {
    const before = { programName, exercises, contentItems, surveyItems, supplementItems }
    clearAll()
    toast("Program wyczyszczony", { action: { label: "Cofnij", onClick: () => useProgramBuilder.setState(before) } })
  }

  function handlePrint() {
    const data = {
      programName,
      exercises: exercises.map((ex) => ({
        exerciseId: ex.exerciseId,
        name: ex.name,
        thumbnailUrl: ex.thumbnailUrl,
        sets: ex.sets,
        reps: ex.reps,
        durationSeconds: ex.durationSeconds,
        restSeconds: ex.restSeconds,
        notes: ex.notes,
      })),
      contentItems: contentItems.map((c) => ({
        contentId: c.contentId,
        name: c.name,
        type: c.type,
        fileUrl: c.fileUrl,
        externalUrl: c.externalUrl,
      })),
    }
    sessionStorage.setItem("builderPrint", JSON.stringify(data))
    window.open("/drukuj/builder", "_blank")
  }

  async function handleSaveTemplate() {
    if (!exercises.length) return
    setSaving(true)
    try {
      const template = await createTemplate({ name: programName })
      for (let i = 0; i < exercises.length; i++) {
        const ex = exercises[i]
        await addExerciseToTemplate(template.id, ex.exerciseId, {
          order: i + 1,
          sets: ex.sets,
          reps: ex.reps ?? undefined,
          duration: ex.durationSeconds ?? undefined,
          rest: ex.restSeconds ?? undefined,
          notes: ex.notes || undefined,
        })
      }
      for (const s of surveyItems) {
        await addSurveyToTemplate(template.id, s.surveyId, s.schedule)
      }
      for (const s of supplementItems) {
        await addSupplementToTemplate(template.id, s.supplementId)
      }
      toast.success(`Szablon "${programName}" zapisany`)
      clearAll()
      close()
      router.push(`/biblioteka/szablony/${template.id}`)
    } catch {
      toast.error("Nie udało się zapisać szablonu")
    } finally {
      setSaving(false)
    }
  }

  async function handleCreatePatient() {
    if (!newFirst.trim() || !newLast.trim()) return
    setCreatingPatient(true)
    try {
      const patient = await createPatient({ firstName: newFirst.trim(), lastName: newLast.trim(), email: newEmail.trim() || undefined })
      const entry = { id: patient.id, first_name: patient.first_name, last_name: patient.last_name }
      setPatients((prev) => [...prev, entry].sort((a, b) => a.last_name.localeCompare(b.last_name, "pl")))
      setSelectedPatient(patient.id)
      setShowNewPatient(false)
      setNewFirst("")
      setNewLast("")
      setNewEmail("")
      toast.success(`Pacjent ${patient.first_name} ${patient.last_name} dodany`)
    } catch {
      toast.error("Nie udało się dodać pacjenta")
    } finally {
      setCreatingPatient(false)
    }
  }

  // Portal to <body>: the sidebar uses backdrop-blur, which would trap a `fixed` overlay inside it.
  return createPortal(
    <>
      <div className="fixed inset-0 z-[60] flex justify-center overflow-hidden bg-black/40 sm:items-center sm:p-4">
        {/* Pola na telefonie mają 16 px, bo przy mniejszych iPhone sam przybliża stronę */}
        <div className="flex h-full w-full min-w-0 flex-col bg-gray-50 shadow-2xl max-sm:[&_input]:text-[16px] max-sm:[&_select]:text-[16px] sm:h-auto sm:max-h-[90vh] sm:max-w-2xl sm:rounded-2xl">

          {/* ── EDITOR VIEW ──────────────────────────────────────── */}
          {view === "editor" && (
            <>
              {/* Header */}
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 px-4 pb-3 pt-[calc(0.75rem+env(safe-area-inset-top))] sm:px-5 sm:py-3.5 bg-white sm:rounded-t-2xl border-b border-gray-200">
                <div className="flex flex-1 basis-full items-center gap-3 min-w-0 sm:basis-0">
                  <button onClick={close} aria-label="Zamknij edytor" className="-ml-2 flex size-11 shrink-0 items-center justify-center rounded-full text-gray-500 transition-colors hover:bg-gray-100 sm:ml-0 sm:size-7">
                    <X size={18} />
                  </button>
                  <div className="flex flex-1 items-center gap-1.5 min-w-0">
                    <input
                      value={programName}
                      onChange={(e) => setProgramName(e.target.value)}
                      className="font-semibold text-gray-900 bg-transparent focus:outline-none focus:bg-gray-100 focus:px-2 rounded text-sm max-sm:h-11 min-w-0 flex-1 transition-all"
                      placeholder="Nazwa programu"
                    />
                    <Pencil size={12} className="text-gray-300 shrink-0" />
                  </div>
                </div>
                <div className="flex items-center gap-2 max-sm:w-full sm:shrink-0">
                  <button
                    onClick={handleClear}
                    disabled={!hasItems}
                    className="max-sm:order-last max-sm:ml-auto disabled:opacity-40 h-10 sm:h-8 px-3.5 sm:px-3 rounded-full text-sm sm:text-xs font-medium text-red-600 hover:bg-red-50 transition-colors"
                  >
                    Wyczyść
                  </button>
                  <button
                    onClick={handlePrint}
                    disabled={!exercises.length}
                    className="inline-flex items-center gap-1.5 h-10 sm:h-8 px-3.5 sm:px-3 rounded-full border border-gray-300 bg-white text-sm sm:text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-40 transition-colors"
                    title="Drukuj / PDF"
                  >
                    <Printer size={13} />
                    PDF
                  </button>
                  <button
                    onClick={handleSaveTemplate}
                    disabled={saving || !exercises.length}
                    className="inline-flex items-center gap-1.5 h-10 sm:h-8 px-3.5 sm:px-3 rounded-full border border-gray-300 bg-white text-sm sm:text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-40 transition-colors"
                  >
                    <Save size={13} />
                    Szablon
                  </button>
                  <button
                    onClick={() => setView("assign")}
                    disabled={!hasItems}
                    className="hidden sm:inline-flex items-center gap-1.5 h-8 px-4 rounded-full bg-navy-600 hover:bg-navy-700 disabled:opacity-40 text-white text-sm sm:text-xs font-medium transition-colors"
                  >
                    <Send size={13} />
                    Przypisz
                  </button>
                </div>
              </div>

              {/* Content */}
              <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain p-4 max-sm:pb-8">
                {!hasItems ? (
                  <div className="flex flex-col items-center justify-center py-16 text-center">
                    <Dumbbell size={32} className="text-gray-300 mb-3" />
                    <p className="text-sm text-gray-400">Zaznacz ćwiczenia z biblioteki</p>
                    <p className="text-sm sm:text-xs text-gray-300 mt-1">lub kliknij ćwiczenie → „Dodaj do programu”</p>
                  </div>
                ) : (
                  <>
                    {/* Exercise grid */}
                    {exercises.length > 0 && (
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 sm:gap-3">
                        {exercises.map((item) => (
                          <BuilderCard key={item.itemId} item={item} onPreview={setPreviewItem} />
                        ))}
                      </div>
                    )}

                    {/* Educational materials */}
                    <div>
                      <div className="flex items-center justify-between gap-2 sm:mb-1.5">
                        <div className="flex items-center gap-2">
                          <BookOpen size={12} className="text-gray-400" />
                          <span className="text-sm sm:text-xs font-medium text-gray-500">
                            Materiały edukacyjne {contentItems.length > 0 && `(${contentItems.length})`}
                          </span>
                        </div>
                        <button
                          onClick={() => setContentPickerOpen(!contentPickerOpen)}
                          className={`flex min-h-11 items-center gap-1 rounded-lg px-2 text-sm sm:text-xs transition-colors sm:min-h-0 sm:py-1 ${contentPickerOpen ? "bg-navy-100 text-navy-700" : "text-navy-500 hover:bg-navy-50"}`}
                        >
                          <Plus size={11} /> Dodaj materiał
                        </button>
                      </div>

                      {contentItems.length > 0 && (
                        <div className="space-y-1 mb-2">
                          {contentItems.map((c) => (
                            <div key={c.contentId} className="flex items-center gap-3 bg-white rounded-xl border border-gray-100 px-3 py-2">
                              <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${c.type === "pdf" ? "bg-red-50" : "bg-navy-50"}`}>
                                {c.type === "pdf" ? <FileText size={13} className="text-red-500" /> : <ExternalLink size={13} className="text-navy-500" />}
                              </div>
                              <span className="text-sm sm:text-xs text-gray-800 flex-1 truncate">{c.name}</span>
                              <button onClick={() => removeContent(c.contentId)} aria-label="Usuń" className="-my-1 -mr-2 flex size-11 shrink-0 items-center justify-center rounded-full hover:bg-red-50 text-gray-400 sm:m-0 sm:size-6 hover:text-red-500 transition-colors">
                                <Trash2 size={13} />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}

                      {contentPickerOpen && (
                        <div className="bg-white rounded-[20px] border border-gray-200 overflow-hidden">
                          <div className="p-2 border-b border-gray-100">
                            <div className="relative">
                              <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
                              <input
                                value={contentSearch}
                                onChange={(e) => setContentSearch(e.target.value)}
                                placeholder="Szukaj materiałów..."
                                className="w-full h-11 sm:h-7 pl-8 sm:pl-7 pr-2 text-sm sm:text-xs border border-gray-200 rounded-[14px] focus:outline-none focus:ring-2 focus:ring-navy-300"
                                autoFocus={!isTouch}
                              />
                            </div>
                          </div>
                          <div className="max-h-72 overflow-y-auto overscroll-contain sm:max-h-48">
                            {filteredContent.length === 0 ? (
                              <p className="text-sm sm:text-xs text-gray-400 text-center py-4">Brak wyników</p>
                            ) : filteredContent.map((c) => {
                              const selected = hasContent(c.id)
                              return (
                                <button
                                  key={c.id}
                                  onClick={() => selected ? removeContent(c.id) : addContent({ contentId: c.id, name: c.name, type: c.type, fileUrl: c.file_url, externalUrl: c.external_url })}
                                  className={`w-full flex min-h-12 items-center gap-2.5 px-3 py-2 text-left sm:min-h-0 border-b border-gray-50 last:border-0 transition-colors ${selected ? "bg-navy-50" : "hover:bg-gray-50"}`}
                                >
                                  <div className={`w-6 h-6 rounded flex items-center justify-center shrink-0 ${c.type === "pdf" ? "bg-red-50" : "bg-navy-50"}`}>
                                    {c.type === "pdf" ? <FileText size={11} className="text-red-500" /> : <ExternalLink size={11} className="text-navy-500" />}
                                  </div>
                                  <span className="text-sm sm:text-xs text-gray-800 flex-1 truncate">{c.name}</span>
                                  {selected ? <span className="text-sm sm:text-xs text-navy-500 shrink-0">✓</span> : <Plus size={11} className="text-gray-400 shrink-0" />}
                                </button>
                              )
                            })}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Supplements */}
                    <div>
                      <div className="flex items-center justify-between gap-2 sm:mb-1.5">
                        <div className="flex items-center gap-2">
                          <ShoppingCart size={12} className="text-gray-400" />
                          <span className="text-sm sm:text-xs font-medium text-gray-500">
                            Suplementy {supplementItems.length > 0 && `(${supplementItems.length})`}
                          </span>
                        </div>
                        <button
                          onClick={() => setSuppPickerOpen(!suppPickerOpen)}
                          className={`flex min-h-11 items-center gap-1 rounded-lg px-2 text-sm sm:text-xs transition-colors sm:min-h-0 sm:py-1 ${suppPickerOpen ? "bg-navy-100 text-navy-700" : "text-navy-500 hover:bg-navy-50"}`}
                        >
                          <Plus size={11} /> Dodaj suplement
                        </button>
                      </div>

                      {supplementItems.length > 0 && (
                        <div className="space-y-1 mb-2">
                          {supplementItems.map((s) => (
                            <div key={s.supplementId} className="flex items-center gap-3 bg-white rounded-xl border border-gray-100 px-3 py-2">
                              <div className="w-7 h-7 rounded-lg overflow-hidden bg-gray-100 shrink-0 flex items-center justify-center">
                                {s.imageUrl
                                  ? <img src={s.imageUrl} alt={s.name} className="w-full h-full object-cover" />
                                  : <ShoppingCart size={13} className="text-gray-300" />}
                              </div>
                              <span className="text-sm sm:text-xs text-gray-800 flex-1 truncate">{s.name}</span>
                              {s.price !== null && <span className="text-sm sm:text-xs text-gray-400 shrink-0">{s.price} zł</span>}
                              <button onClick={() => removeSupplement(s.supplementId)} aria-label="Usuń" className="-my-1 -mr-2 flex size-11 shrink-0 items-center justify-center rounded-full hover:bg-red-50 text-gray-400 sm:m-0 sm:size-6 hover:text-red-500 transition-colors">
                                <Trash2 size={13} />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}

                      {suppPickerOpen && (
                        <div className="bg-white rounded-[20px] border border-gray-200 overflow-hidden">
                          <div className="p-2 border-b border-gray-100">
                            <div className="relative">
                              <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
                              <input
                                value={suppSearch}
                                onChange={(e) => setSuppSearch(e.target.value)}
                                placeholder="Szukaj suplementów..."
                                className="w-full h-11 sm:h-7 pl-8 sm:pl-7 pr-2 text-sm sm:text-xs border border-gray-200 rounded-[14px] focus:outline-none focus:ring-2 focus:ring-navy-300"
                                autoFocus={!isTouch}
                              />
                            </div>
                          </div>
                          <div className="max-h-72 overflow-y-auto overscroll-contain sm:max-h-48">
                            {filteredSupplements.length === 0 ? (
                              <p className="text-sm sm:text-xs text-gray-400 text-center py-4">Brak wyników</p>
                            ) : filteredSupplements.map((s) => {
                              const selected = hasSupplement(s.id)
                              return (
                                <button
                                  key={s.id}
                                  onClick={() => selected
                                    ? removeSupplement(s.id)
                                    : addSupplement({ supplementId: s.id, name: s.name, imageUrl: s.image_url, price: s.price, formedsHandle: s.formeds_handle, notes: "" })}
                                  className={`w-full flex min-h-12 items-center gap-2.5 px-3 py-2 text-left sm:min-h-0 border-b border-gray-50 last:border-0 transition-colors ${selected ? "bg-navy-50" : "hover:bg-gray-50"}`}
                                >
                                  <div className="w-7 h-7 rounded-lg overflow-hidden bg-gray-100 shrink-0 flex items-center justify-center">
                                    {s.image_url
                                      ? <img src={s.image_url} alt={s.name} className="w-full h-full object-cover" />
                                      : <ShoppingCart size={11} className="text-gray-300" />}
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <span className="text-sm sm:text-xs text-gray-800 truncate block">{s.name}</span>
                                    {s.price !== null && <span className="text-sm sm:text-xs text-gray-400">{s.price} zł</span>}
                                  </div>
                                  {selected ? <span className="text-sm sm:text-xs text-navy-500 shrink-0">✓</span> : <Plus size={11} className="text-gray-400 shrink-0" />}
                                </button>
                              )
                            })}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Surveys */}
                    <div>
                      <div className="flex items-center justify-between gap-2 sm:mb-1.5">
                        <div className="flex items-center gap-2">
                          <ClipboardList size={12} className="text-gray-400" />
                          <span className="text-sm sm:text-xs font-medium text-gray-500">
                            Kwestionariusze {surveyItems.length > 0 && `(${surveyItems.length})`}
                          </span>
                        </div>
                        <button
                          onClick={() => setSurveyPickerOpen(!surveyPickerOpen)}
                          className={`flex min-h-11 items-center gap-1 rounded-lg px-2 text-sm sm:text-xs transition-colors sm:min-h-0 sm:py-1 ${surveyPickerOpen ? "bg-navy-100 text-navy-700" : "text-navy-500 hover:bg-navy-50"}`}
                        >
                          <Plus size={11} /> Dodaj kwestionariusz
                        </button>
                      </div>

                      {surveyItems.length > 0 && (
                        <div className="space-y-1 mb-2">
                          {surveyItems.map((s) => {
                            const scheduleLabel = s.schedule === "on_start" ? "Na start" : s.schedule === "on_end" ? "Na koniec" : s.schedule === "weekly" ? "Co tydzień" : s.schedule
                            return (
                              <div key={s.surveyId} className="flex items-center gap-3 bg-white rounded-xl border border-gray-100 px-3 py-2">
                                <div className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 bg-navy-50">
                                  <ClipboardList size={13} className="text-navy-500" />
                                </div>
                                <span className="text-sm sm:text-xs text-gray-800 flex-1 truncate">{s.name}</span>
                                <span className="text-sm sm:text-xs text-gray-400 shrink-0">{scheduleLabel}</span>
                                <button onClick={() => removeSurvey(s.surveyId)} aria-label="Usuń" className="-my-1 -mr-2 flex size-11 shrink-0 items-center justify-center rounded-full hover:bg-red-50 text-gray-400 sm:m-0 sm:size-6 hover:text-red-500 transition-colors">
                                  <Trash2 size={13} />
                                </button>
                              </div>
                            )
                          })}
                        </div>
                      )}

                      {surveyPickerOpen && (
                        <div className="bg-white rounded-[20px] border border-gray-200 overflow-hidden">
                          <div className="p-2 border-b border-gray-100">
                            <div className="relative">
                              <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
                              <input
                                value={surveySearch}
                                onChange={(e) => setSurveySearch(e.target.value)}
                                placeholder="Szukaj kwestionariuszy..."
                                className="w-full h-11 sm:h-7 pl-8 sm:pl-7 pr-2 text-sm sm:text-xs border border-gray-200 rounded-[14px] focus:outline-none focus:ring-2 focus:ring-navy-300"
                                autoFocus={!isTouch}
                              />
                            </div>
                          </div>
                          <div className="max-h-72 overflow-y-auto overscroll-contain sm:max-h-48">
                            {filteredSurveys.length === 0 ? (
                              <p className="text-sm sm:text-xs text-gray-400 text-center py-4">Brak wyników</p>
                            ) : filteredSurveys.map((s) => {
                              const selected = hasSurvey(s.id)
                              return (
                                <div key={s.id} className={`flex flex-wrap items-center gap-2.5 px-3 py-2 border-b sm:flex-nowrap border-gray-50 last:border-0 ${selected ? "bg-navy-50" : ""}`}>
                                  <div className="w-6 h-6 rounded flex items-center justify-center shrink-0 bg-navy-50">
                                    <ClipboardList size={11} className="text-navy-500" />
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <span className="text-sm sm:text-xs text-gray-800 truncate block">{s.name}</span>
                                    {s.question_count !== undefined && (
                                      <span className="text-sm sm:text-xs text-gray-400">{s.question_count} {s.question_count === 1 ? "pytanie" : s.question_count < 5 ? "pytania" : "pytań"}</span>
                                    )}
                                  </div>
                                  {selected ? (
                                    <span className="text-sm sm:text-xs text-navy-500 shrink-0">✓</span>
                                  ) : (
                                    <div className="flex shrink-0 items-center gap-2 max-sm:w-full sm:gap-1">
                                      <select
                                        value={surveySchedules[s.id] ?? "on_start"}
                                        onChange={(e) => setSurveySchedules((prev) => ({ ...prev, [s.id]: e.target.value }))}
                                        className="h-11 min-w-0 flex-1 rounded-xl border border-gray-200 bg-white px-2 text-sm sm:text-xs sm:h-6 sm:flex-none sm:rounded sm:px-1 focus:outline-none"
                                        onClick={(e) => e.stopPropagation()}
                                      >
                                        <option value="on_start">Na start programu</option>
                                        <option value="on_end">Na koniec programu</option>
                                        <option value="weekly">Co tydzień</option>
                                      </select>
                                      <button
                                        onClick={() => addSurvey({ surveyId: s.id, name: s.name, schedule: surveySchedules[s.id] ?? "on_start" })}
                                        className="h-11 px-4 text-sm sm:text-xs sm:h-6 sm:px-2 bg-navy-500 hover:bg-navy-600 text-white rounded-full transition-colors"
                                      >
                                        Dodaj
                                      </button>
                                    </div>
                                  )}
                                </div>
                              )
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>

              {/* Footer */}
              {hasItems && (
                <div className="flex items-center justify-between gap-3 border-t border-gray-200 bg-white px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:rounded-b-2xl sm:px-5 sm:pb-3">
                  <p className="min-w-0 text-sm text-gray-600" aria-live="polite">
                    {exercises.length} {plural(exercises.length, "ćwiczenie", "ćwiczenia", "ćwiczeń")}{time && `, ${time}`}
                    <span className="hidden sm:inline">{extras}</span>
                  </p>
                  <button
                    onClick={() => setView("assign")}
                    className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full bg-navy-600 px-5 text-[15px] font-semibold text-white transition-colors hover:bg-navy-700 sm:hidden"
                  >
                    <Send size={13} />
                    Przypisz
                  </button>
                </div>
              )}
            </>
          )}

          {/* ── ASSIGN VIEW ──────────────────────────────────────── */}
          {view === "assign" && (
            <>
              {/* Header */}
              <div className="flex items-center gap-3 px-4 pb-3 pt-[calc(0.75rem+env(safe-area-inset-top))] sm:px-5 sm:py-3.5 bg-white sm:rounded-t-2xl border-b border-gray-200">
                <button
                  onClick={() => setView("editor")}
                  aria-label="Wróć do edytora"
                  className="-ml-2 flex size-11 shrink-0 items-center justify-center rounded-full text-gray-500 transition-colors hover:bg-gray-100 sm:ml-0 sm:size-7"
                >
                  <ArrowLeft size={18} />
                </button>
                <h2 className="text-base sm:text-sm font-semibold text-gray-900">Przypisz program pacjentowi</h2>
              </div>

              {/* Form */}
              <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain p-4 max-sm:pb-8 sm:p-5">

                {/* Program name — editable before sending */}
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-gray-700">Nazwa programu</label>
                  <input
                    value={programName}
                    onChange={(e) => setProgramName(e.target.value)}
                    placeholder="Nazwa programu"
                    className="w-full h-11 px-3 text-sm border border-gray-200 rounded-[14px] bg-white focus:outline-none focus:ring-2 focus:ring-navy-400/40 focus:border-navy-400"
                  />
                </div>

                {/* Patient picker */}
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-gray-700">Wybierz pacjenta</label>
                  <div className="relative">
                    <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                    <input
                      value={patientSearch}
                      onChange={(e) => { setPatientSearch(e.target.value); setPatientDropOpen(true) }}
                      onFocus={() => setPatientDropOpen(true)}
                      placeholder={selectedPatientObj ? `${selectedPatientObj.first_name} ${selectedPatientObj.last_name}` : "Szukaj pacjenta..."}
                      className="w-full h-11 pl-9 pr-3 text-sm border border-gray-200 rounded-[14px] bg-white focus:outline-none focus:ring-2 focus:ring-navy-400/40 focus:border-navy-400"
                    />
                    {selectedPatientObj && !patientDropOpen && (
                      <button
                        onClick={() => { setSelectedPatient(""); setPatientSearch(""); setPatientDropOpen(true) }}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                      >
                        <X size={14} />
                      </button>
                    )}
                  </div>

                  {/* Dropdown */}
                  {patientDropOpen && (
                    <>
                      <div className="fixed inset-0 z-10" onClick={() => { setPatientDropOpen(false); if (!selectedPatient) setPatientSearch("") }} />
                      <div className="relative z-20">
                        <div className="bg-white border border-gray-200 rounded-xl shadow-lg max-h-48 overflow-y-auto -mt-1">
                          {filteredPatients.length === 0 ? (
                            <p className="px-4 py-3 text-sm text-gray-400">Brak wyników</p>
                          ) : filteredPatients.map((p) => (
                            <button
                              key={p.id}
                              type="button"
                              onMouseDown={() => { setSelectedPatient(p.id); setPatientSearch(""); setPatientDropOpen(false) }}
                              className={`w-full text-left px-4 py-2.5 text-sm hover:bg-navy-50 transition-colors ${selectedPatient === p.id ? "bg-navy-50 text-navy-700 font-medium" : "text-gray-700"}`}
                            >
                              {p.first_name} {p.last_name}
                            </button>
                          ))}
                        </div>
                      </div>
                    </>
                  )}

                  {/* Add new patient */}
                  {!showNewPatient ? (
                    <button
                      onClick={() => setShowNewPatient(true)}
                      className="flex items-center gap-1.5 text-sm sm:text-xs text-navy-600 hover:text-navy-700 hover:underline mt-1 transition-colors"
                    >
                      <UserPlus size={12} />
                      Dodaj nowego pacjenta
                    </button>
                  ) : (
                    <div className="mt-2 p-3 rounded-xl border border-navy-200 bg-navy-50/40 space-y-2">
                      <p className="text-sm sm:text-xs font-medium text-gray-700">Nowy pacjent</p>
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          value={newFirst}
                          onChange={(e) => setNewFirst(e.target.value)}
                          placeholder="Imię *"
                          className="min-w-0 h-11 px-3 text-sm border border-gray-200 rounded-[14px] bg-white focus:outline-none focus:ring-2 focus:ring-navy-300"
                          autoFocus
                        />
                        <input
                          value={newLast}
                          onChange={(e) => setNewLast(e.target.value)}
                          placeholder="Nazwisko *"
                          className="min-w-0 h-11 px-3 text-sm border border-gray-200 rounded-[14px] bg-white focus:outline-none focus:ring-2 focus:ring-navy-300"
                        />
                      </div>
                      <input
                        type="email"
                        value={newEmail}
                        onChange={(e) => {
                          setNewEmail(e.target.value)
                          setEmailDuplicate(null)
                          if (emailCheckTimer.current) clearTimeout(emailCheckTimer.current)
                          if (e.target.value.includes("@")) {
                            emailCheckTimer.current = setTimeout(async () => {
                              const found = await findPatientByEmail(e.target.value)
                              setEmailDuplicate(found)
                            }, 500)
                          }
                        }}
                        placeholder="E-mail (do powiadomienia o programie)"
                        onKeyDown={(e) => e.key === "Enter" && handleCreatePatient()}
                        className={`w-full h-11 px-3 text-sm border rounded-[14px] bg-white focus:outline-none focus:ring-1 focus:ring-navy-400 ${emailDuplicate ? "border-amber-400" : "border-gray-200"}`}
                      />
                      {emailDuplicate && (
                        <div className="flex items-center gap-2 px-2.5 py-2 rounded-lg bg-amber-50 border border-amber-200">
                          <AlertTriangle size={13} className="text-amber-500 shrink-0" />
                          <span className="text-sm sm:text-xs text-amber-800">Już istnieje: </span>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedPatient(emailDuplicate.id)
                              setShowNewPatient(false)
                              setNewFirst(""); setNewLast(""); setNewEmail("")
                              setEmailDuplicate(null)
                            }}
                            className="text-sm sm:text-xs font-semibold text-amber-700 hover:underline"
                          >
                            {emailDuplicate.first_name} {emailDuplicate.last_name} — wybierz
                          </button>
                        </div>
                      )}
                      <div className="flex gap-2">
                        <button
                          onClick={() => { setShowNewPatient(false); setNewFirst(""); setNewLast(""); setNewEmail("") }}
                          className="flex-1 h-11 sm:h-8 text-sm sm:text-xs text-gray-600 border border-gray-300 rounded-full hover:bg-gray-50 transition-colors"
                        >
                          Anuluj
                        </button>
                        <button
                          onClick={handleCreatePatient}
                          disabled={!newFirst.trim() || !newLast.trim() || creatingPatient}
                          className="flex-1 h-11 sm:h-8 text-sm sm:text-xs bg-navy-600 hover:bg-navy-700 disabled:opacity-50 text-white rounded-full flex items-center justify-center gap-1.5 transition-colors"
                        >
                          {creatingPatient ? <Loader2 size={11} className="animate-spin" /> : <UserPlus size={11} />}
                          Utwórz i wybierz
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Date + duration */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="min-w-0 space-y-1.5">
                    <label className="text-sm font-medium text-gray-700">Data rozpoczęcia</label>
                    <input
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="block w-full min-w-0 appearance-none h-11 px-3 text-sm border border-gray-200 rounded-[14px] bg-white focus:outline-none focus:ring-2 focus:ring-navy-400/40 focus:border-navy-400"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium text-gray-700">Czas trwania</label>
                    <select
                      value={durationWeeks}
                      onChange={(e) => setDurationWeeks(e.target.value)}
                      className="w-full h-11 px-3 text-sm border border-gray-200 rounded-[14px] bg-white focus:outline-none focus:ring-2 focus:ring-navy-400/40 focus:border-navy-400"
                    >
                      <option value="0">Bez ograniczenia</option>
                      {[1, 2, 3, 4, 6, 8, 12, 16, 24].map((w) => (
                        <option key={w} value={String(w)}>
                          {w} {w === 1 ? "tydzień" : w < 5 ? "tygodnie" : "tygodni"}
                        </option>
                      ))}
                    </select>
                    {durationWeeks !== "0" && (
                      <p className="text-sm sm:text-xs text-gray-400">Koniec: {endDateLabel(startDate, durationWeeks)}</p>
                    )}
                  </div>
                </div>

                {/* Summary with exercise list */}
                <div className="bg-white rounded-[20px] border border-gray-200 overflow-hidden">
                  <button
                    onClick={() => setShowExerciseList(!showExerciseList)}
                    className="w-full flex items-center justify-between px-4 py-3 text-left hover:bg-gray-50 transition-colors"
                  >
                    <div>
                      <p className="text-sm sm:text-xs font-medium text-gray-500">Program zawiera</p>
                      <p className="text-sm text-gray-700 mt-0.5">
                        {exercises.length} {plural(exercises.length, "ćwiczenie", "ćwiczenia", "ćwiczeń")}{time && `, ${time}`}
                        {extras}
                      </p>
                    </div>
                    {exercises.length > 0 && (
                      showExerciseList
                        ? <ChevronUp size={14} className="text-gray-400 shrink-0" />
                        : <ChevronDown size={14} className="text-gray-400 shrink-0" />
                    )}
                  </button>

                  {showExerciseList && exercises.length > 0 && (
                    <div className="border-t border-gray-100 divide-y divide-gray-50 max-h-48 overflow-y-auto">
                      {exercises.map((ex, i) => {
                        const mediaSrc = ex.thumbnailUrl ?? ex.animatedGifUrl
                        return (
                          <div key={ex.itemId} className="flex items-center gap-2.5 px-4 py-2">
                            <span className="text-sm sm:text-xs text-gray-400 w-4 shrink-0">{i + 1}.</span>
                            {mediaSrc ? (
                              <img src={mediaSrc} alt={ex.name} className="w-8 h-8 rounded object-contain bg-gray-50 shrink-0" />
                            ) : (
                              <div className="w-8 h-8 rounded bg-gray-100 shrink-0 flex items-center justify-center">
                                <Dumbbell size={12} className="text-gray-300" />
                              </div>
                            )}
                            <span className="text-sm sm:text-xs text-gray-800 flex-1 truncate">{ex.name}</span>
                            <span className="text-sm sm:text-xs text-gray-400 shrink-0">
                              {ex.sets}×{ex.reps ? ex.reps : ex.durationSeconds ? `${ex.durationSeconds}s` : "—"}
                            </span>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>

                {/* Save as template */}
                <label className="flex items-center gap-2.5 cursor-pointer group">
                  <input
                    type="checkbox"
                    checked={saveAsTemplate}
                    onChange={(e) => setSaveAsTemplate(e.target.checked)}
                    className="w-4 h-4 accent-navy-600"
                  />
                  <span className="text-sm text-gray-700 group-hover:text-gray-900 transition-colors">Zapisz jako szablon</span>
                </label>
              </div>

              {/* Footer */}
              <div className="flex items-center justify-end gap-3 border-t border-gray-200 bg-white px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:rounded-b-2xl sm:px-5 sm:py-4">
                <button
                  onClick={() => setView("editor")}
                  className="h-11 sm:h-9 px-5 sm:px-4 rounded-full border border-gray-300 bg-white text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  Wróć
                </button>
                <button
                  onClick={handleAssign}
                  disabled={saving || !selectedPatient || exercises.length === 0}
                  className="inline-flex max-sm:flex-1 justify-center items-center gap-1.5 h-11 sm:h-9 px-5 rounded-full bg-navy-600 hover:bg-navy-700 disabled:opacity-50 text-white text-sm font-medium transition-colors"
                >
                  {saving ? <><Loader2 size={14} className="animate-spin" /> Wysyłam...</> : <><Send size={14} /> Wyślij</>}
                </button>
              </div>
            </>
          )}

        </div>
      </div>

      {/* GIF preview modal — above the builder panel */}
      {previewItem && (
        <ExercisePreviewModal item={previewItem} onClose={() => setPreviewItem(null)} />
      )}
    </>,
    document.body,
  )
}
