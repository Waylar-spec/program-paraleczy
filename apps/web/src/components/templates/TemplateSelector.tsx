"use client"

import { useState, useMemo, useRef, useEffect, Fragment } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { LayoutTemplate, X, Dumbbell, Search, Check, Pencil, ExternalLink, Trash2, ChevronDown } from "lucide-react"
import { useProgramBuilder } from "@/store/programBuilder"
import { updateTemplate, deleteTemplate } from "@/lib/actions/templates"
import { toast } from "sonner"
import { BODY_PARTS } from "@/lib/exercise-taxonomy"
import { plural } from "@/lib/analytics/alerts"
import { minutesLabel, minutesRange } from "@/lib/workout-time"
import type { TimedExercise } from "@/components/patient/session/model"
import { groupTemplates, type PhaseLink, type TemplateGroup } from "@/lib/template-groups"


type ItemExercise = TimedExercise & { id: string; name: string; thumbnail_url: string | null; animated_gif_url?: string | null }

type TemplateItem = {
  id: string
  order: number | null
  sets: number | null
  reps: number | null
  duration_seconds: number | null
  rest_seconds: number | null
  notes: string | null
  exercises: ItemExercise | ItemExercise[] | null
}

type Template = {
  id: string
  name: string
  description: string | null
  body_part: string | null
  /** Czas treningu z przerwami, policzony na serwerze. */
  minutes: number | null
  program_template_items: TemplateItem[]
}

interface EditModalProps {
  template: Template
  onClose: () => void
  onSaved: (updated: Template) => void
}

function EditModal({ template, onClose, onSaved }: EditModalProps) {
  const [name, setName] = useState(template.name)
  const [bodyPart, setBodyPart] = useState(template.body_part ?? "")
  const [description, setDescription] = useState(template.description ?? "")
  const [saving, setSaving] = useState(false)

  async function handleSave() {
    setSaving(true)
    try {
      await updateTemplate(template.id, {
        name: name || template.name,
        bodyPart: bodyPart || undefined,
        description: description || undefined,
      })
      onSaved({ ...template, name: name || template.name, body_part: bodyPart || null, description: description || null })
      toast.success("Zapisano zmiany")
    } catch {
      toast.error("Nie udało się zapisać zmian")
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-[60] bg-black/50 flex items-center justify-center p-4" onClick={e => { if (e.target === e.currentTarget) onClose() }}>
      <div className="bg-white rounded-[24px] shadow-xl w-full max-w-sm max-h-[calc(100dvh-2rem)] overflow-y-auto">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <h3 className="text-[19px] font-semibold text-gray-900">Edytuj szablon</h3>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors">
            <X size={15} className="text-gray-500" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-gray-700">Nazwa szablonu</label>
            <input
              value={name}
              onChange={e => setName(e.target.value)}
              className="w-full h-11 px-3 text-sm border border-gray-200 rounded-[14px] focus:outline-none focus:ring-2 focus:ring-navy-300"
              autoFocus
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-gray-700">Okolica ciała</label>
            <select
              value={bodyPart}
              onChange={e => setBodyPart(e.target.value)}
              className="w-full h-11 px-3 text-sm border border-gray-200 rounded-[14px] focus:outline-none focus:ring-2 focus:ring-navy-300 bg-white"
            >
              <option value="">— wybierz —</option>
              {BODY_PARTS.map(bp => <option key={bp} value={bp}>{bp}</option>)}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-gray-700">Opis (opcjonalnie)</label>
            <textarea
              value={description}
              onChange={e => setDescription(e.target.value)}
              rows={2}
              className="w-full px-3 py-2 text-sm border border-gray-200 rounded-[14px] focus:outline-none focus:ring-2 focus:ring-navy-300 resize-none"
              placeholder="Krótki opis szablonu..."
            />
          </div>
        </div>

        <div className="px-5 pb-5 flex gap-3">
          <button onClick={onClose} className="flex-1 h-10 rounded-full border border-gray-300 bg-white text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors">
            Anuluj
          </button>
          <button
            onClick={handleSave}
            disabled={saving || !name}
            className="flex-1 h-10 rounded-full bg-navy-500 hover:bg-navy-600 disabled:opacity-50 text-white text-sm font-medium transition-colors"
          >
            {saving ? "Zapisuję..." : "Zapisz"}
          </button>
        </div>
      </div>
    </div>
  )
}

const PAGE_SIZE = 24

const exercisesLabel = (n: number) => `${n} ${plural(n, "ćwiczenie", "ćwiczenia", "ćwiczeń")}`
const exerciseOf = (item: TemplateItem) => (Array.isArray(item.exercises) ? item.exercises[0] : item.exercises)

/** Program z fazami: jedna karta, fazy pokazują się pod spodem po kliknięciu. */
function GroupCard({ group, open, selected, onToggle }: { group: TemplateGroup<Template>; open: boolean; selected: boolean; onToggle: () => void }) {
  // Po jednym zdjęciu z każdej fazy, bez powtórek
  const thumbs: string[] = []
  for (const { template } of group.phases) {
    const url = template.program_template_items.map((i) => exerciseOf(i)?.thumbnail_url).find((u) => u && !thumbs.includes(u))
    if (url && thumbs.length < 4) thumbs.push(url)
  }
  const bodyPart = group.phases.map((p) => p.template.body_part).find(Boolean)
  const n = group.phases.length
  const time = minutesRange(group.phases.map((p) => p.template.minutes))
  const modules = group.phases[0].label.startsWith("Moduł")
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={open}
      aria-controls={open ? `fazy-${group.key}` : undefined}
      className={`flex flex-col overflow-hidden rounded-[20px] border bg-white text-left transition-all hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy-500 ${
        open || selected ? "border-navy-400 ring-1 ring-navy-300" : "border-transparent hover:border-gray-300"
      }`}
    >
      <span className="flex h-28 w-full shrink-0 items-center justify-center bg-gray-100">
        {thumbs.length > 0
          // eslint-disable-next-line @next/next/no-img-element
          ? thumbs.map((url) => <span key={url} className="h-full min-w-0 flex-1 overflow-hidden"><img src={url} alt="" loading="lazy" className="h-full w-full object-cover" /></span>)
          : <LayoutTemplate size={24} className="text-gray-300" />}
      </span>
      <span className="flex w-full flex-1 items-start gap-3 p-4">
        <span className="min-w-0 flex-1">
          <span className="block text-[17px] font-semibold leading-snug text-gray-900">{group.name}</span>
          {group.subtitle && <span className="mt-0.5 line-clamp-1 text-sm text-gray-500">{group.subtitle}</span>}
          <span className="mt-2 block text-sm text-gray-600">
            {bodyPart ? `${bodyPart}, ` : ""}{n} {modules ? plural(n, "moduł", "moduły", "modułów") : plural(n, "faza", "fazy", "faz")}{time && `, ${time}`}
          </span>
        </span>
        <ChevronDown size={20} aria-hidden className={`mt-0.5 shrink-0 text-gray-500 transition-transform ${open ? "rotate-180" : ""}`} />
      </span>
    </button>
  )
}

export function TemplateSelector({ templates: initialTemplates, phaseLinks = [] }: { templates: Template[]; phaseLinks?: PhaseLink[] }) {
  const [templates, setTemplates] = useState(initialTemplates)
  const [search, setSearch] = useState("")
  const [editing, setEditing] = useState<Template | null>(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [loadedId, setLoadedId] = useState<string | null>(null)
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)
  const [openKey, setOpenKey] = useState<string | null>(null)
  const sentinelRef = useRef<HTMLDivElement>(null)
  const { clearAll, addExercise, setProgramName } = useProgramBuilder()

  // Reset visible count when search changes
  useEffect(() => { setVisibleCount(PAGE_SIZE) }, [search])

  async function handleDelete(templateId: string) {
    setDeleting(true)
    try {
      await deleteTemplate(templateId)
      setTemplates(prev => prev.filter(t => t.id !== templateId))
      if (loadedId === templateId) { clearAll(); setLoadedId(null) }
      toast.success("Szablon usunięty")
      setConfirmDeleteId(null)
    } catch {
      toast.error("Nie udało się usunąć szablonu")
    } finally {
      setDeleting(false)
    }
  }

  const entries = useMemo(() => groupTemplates(templates, phaseLinks), [templates, phaseLinks])
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return entries
    const hit = (...texts: (string | null)[]) => texts.some((x) => x?.toLowerCase().includes(q))
    const templateHit = (t: Template) => hit(t.name, t.body_part, t.description)
    return entries.filter((e) => e.kind === "single"
      ? templateHit(e.template)
      : hit(e.group.name, e.group.subtitle) || e.group.phases.some((p) => templateHit(p.template)))
  }, [entries, search])
  // Jedyny wynik wyszukiwania otwieramy od razu
  const onlyGroup = search.trim() && filtered.length === 1 && filtered[0].kind === "group" ? filtered[0].group.key : null
  const hasMore = visibleCount < filtered.length

  // Infinite scroll sentinel
  useEffect(() => {
    const el = sentinelRef.current
    if (!el) return
    const obs = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) setVisibleCount(c => c + PAGE_SIZE) },
      { rootMargin: "200px" }
    )
    obs.observe(el)
    return () => obs.disconnect()
  }, [hasMore, visibleCount])

  function toggleTemplate(template: Template) {
    if (loadedId === template.id) {
      clearAll()
      setLoadedId(null)
      return
    }
    clearAll()
    setProgramName(template.name)
    const items = [...(template.program_template_items ?? [])].sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    for (const item of items) {
      const ex = Array.isArray(item.exercises) ? item.exercises[0] : item.exercises
      if (!ex) continue
      addExercise({
        exerciseId: ex.id,
        name: ex.name,
        thumbnailUrl: ex.thumbnail_url,
        animatedGifUrl: ex.animated_gif_url ?? null,
        sets: item.sets ?? 3,
        reps: item.reps ?? null,
        durationSeconds: item.duration_seconds ?? null,
        restSeconds: item.rest_seconds,
        timing: ex,
        notes: item.notes ?? "",
      })
    }
    setLoadedId(template.id)
  }

  function handleSaved(updated: Template) {
    setTemplates(prev => prev.map(t => t.id === updated.id ? updated : t))
    if (loadedId === updated.id) setProgramName(updated.name)
    setEditing(null)
  }

  function renderCard(template: Template, phase?: { label: string; title: string }) {
    const selected = loadedId === template.id
    const itemCount = template.program_template_items?.length ?? 0
    const thumbs = (template.program_template_items ?? []).slice(0, 4).map((item) => {
      const ex = Array.isArray(item.exercises) ? item.exercises[0] : item.exercises
      return ex?.thumbnail_url ?? null
    })

    return (
      <div
        key={template.id}
        onClick={() => toggleTemplate(template)}
        className={`relative bg-white rounded-[20px] border cursor-pointer hover:shadow-sm transition-all flex flex-col overflow-hidden ${
          selected ? "border-navy-400 ring-1 ring-navy-300" : "border-transparent hover:border-gray-300"
        }`}
      >
        {/* Checkbox */}
        <div
          className={`absolute top-3 left-3 z-10 w-5 h-5 rounded border-2 flex items-center justify-center transition-colors ${
            selected ? "bg-navy-500 border-navy-500" : "bg-white border-gray-300 hover:border-navy-400"
          }`}
        >
          {selected && <Check size={12} className="text-white" strokeWidth={3} />}
        </div>

        {/* Edit + external link + delete icons */}
        <div className="absolute top-2 right-2 z-10 flex gap-1">
          {confirmDeleteId === template.id ? (
            <>
              <button
                onClick={e => { e.stopPropagation(); setConfirmDeleteId(null) }}
                className="h-7 px-2 rounded-full bg-white border border-gray-300 text-xs text-gray-600 hover:bg-gray-50 transition-colors"
              >
                Anuluj
              </button>
              <button
                onClick={e => { e.stopPropagation(); handleDelete(template.id) }}
                disabled={deleting}
                className="h-7 px-2 rounded-full bg-red-500 hover:bg-red-600 text-white text-xs font-medium disabled:opacity-50 transition-colors"
              >
                {deleting ? "..." : "Usuń"}
              </button>
            </>
          ) : (
            <>
              <button
                onClick={e => { e.stopPropagation(); setEditing(template) }}
                className="p-1.5 rounded-lg bg-white/80 hover:bg-white border border-gray-200 text-gray-400 hover:text-gray-600 transition-colors"
                title="Edytuj szablon"
              >
                <Pencil size={11} />
              </button>
              <Link
                href={`/biblioteka/szablony/${template.id}`}
                prefetch={false}
                onClick={e => e.stopPropagation()}
                className="p-1.5 rounded-lg bg-white/80 hover:bg-white border border-gray-200 text-gray-400 hover:text-gray-600 transition-colors"
                title="Otwórz pełny edytor"
              >
                <ExternalLink size={11} />
              </Link>
              <button
                onClick={e => { e.stopPropagation(); setConfirmDeleteId(template.id) }}
                className="p-1.5 rounded-lg bg-white/80 hover:bg-white border border-gray-200 text-gray-400 hover:text-red-500 transition-colors"
                title="Usuń szablon"
              >
                <Trash2 size={11} />
              </button>
            </>
          )}
        </div>

        {/* Thumbnail strip */}
        {thumbs.some(Boolean) ? (
          <div className="flex h-28 bg-gray-100 shrink-0">
            {thumbs.map((url, i) => (
              <div key={i} className="flex-1 overflow-hidden">
                {url
                  ? <img src={url} alt="" className="w-full h-full object-cover" />
                  : <div className="w-full h-full bg-gray-100 flex items-center justify-center"><Dumbbell size={14} className="text-gray-300" /></div>
                }
              </div>
            ))}
            {itemCount > 4 && (
              <div className="w-10 bg-gray-800/60 flex items-center justify-center shrink-0">
                <span className="text-white text-xs font-medium">+{itemCount - 4}</span>
              </div>
            )}
          </div>
        ) : (
          <div className={`h-28 flex items-center justify-center shrink-0 transition-colors ${selected ? "bg-navy-50" : "bg-gray-50"}`}>
            <LayoutTemplate size={24} className={selected ? "text-navy-400" : "text-gray-300"} />
          </div>
        )}

        {/* Info */}
        <div className="p-4 flex flex-col flex-1">
          {phase && <p className="text-sm font-medium text-navy-600">{phase.label}</p>}
          <p className="text-[17px] font-semibold text-gray-900 leading-snug pr-2">{phase ? phase.title || template.name : template.name}</p>
          {template.description && (
            <p className="text-sm text-gray-500 mt-0.5 line-clamp-1">{template.description}</p>
          )}
          <div className="flex items-center gap-1 mt-2">
            {template.body_part
              ? <span className="text-sm text-gray-600">{template.body_part},</span>
              : <span className="text-xs text-orange-700 bg-orange-50 px-2 py-0.5 rounded-full">Brak okolicy</span>
            }
            <span className="text-sm text-gray-600">
              {itemCount === 0 ? "Brak ćwiczeń" : [exercisesLabel(itemCount), minutesLabel(template.minutes)].filter(Boolean).join(", ")}
            </span>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div>
      <div className="relative mb-5">
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
        <input
          type="text"
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Szukaj szablonu po nazwie, okolicy ciała..."
          className="w-full h-11 pl-9 pr-4 text-sm border border-gray-200 rounded-[14px] focus:outline-none focus:ring-2 focus:ring-navy-300 bg-white"
        />
        {search && (
          <button onClick={() => setSearch("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
            <X size={14} />
          </button>
        )}
      </div>

      <div className="grid grid-flow-row-dense grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.length === 0 && (
          <div className="col-span-full py-16 text-center text-sm text-gray-400">
            Brak szablonów pasujących do „{search}”
          </div>
        )}
        {filtered.slice(0, visibleCount).map((entry) => {
          if (entry.kind === "single") return renderCard(entry.template)
          const { group } = entry
          const open = openKey === group.key || onlyGroup === group.key
          return (
            <Fragment key={group.key}>
              <GroupCard
                group={group}
                open={open}
                selected={group.phases.some((p) => p.template.id === loadedId)}
                onToggle={() => setOpenKey(open ? null : group.key)}
              />
              {open && (
                <section id={`fazy-${group.key}`} aria-label={`Fazy: ${group.name}`} className="col-span-full rounded-[24px] bg-navy-50 p-4 sm:p-5">
                  <h2 className="mb-4 text-[19px] font-semibold text-gray-900">{group.name}</h2>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {group.phases.map((p) => renderCard(p.template, p))}
                  </div>
                </section>
              )}
            </Fragment>
          )
        })}
      </div>

      {/* Infinite scroll sentinel */}
      {hasMore && (
        <div ref={sentinelRef} className="col-span-3 py-4 text-center text-xs text-gray-400">
          Ładowanie... ({visibleCount} / {filtered.length})
        </div>
      )}

      {editing && (
        <EditModal
          template={editing}
          onClose={() => setEditing(null)}
          onSaved={handleSaved}
        />
      )}
    </div>
  )
}
