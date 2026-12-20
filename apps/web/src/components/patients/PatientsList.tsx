"use client"

import { useRef, useState } from "react"
import Link from "next/link"
import { useRouter, usePathname } from "next/navigation"
import { formatDistanceToNow } from "date-fns"
import { pl } from "date-fns/locale"
import { Search, X, Trash2, RotateCcw, ChevronLeft, ChevronRight, Archive, Loader2 } from "lucide-react"
import {
  deletePatient,
  unarchivePatient,
  getPatients,
  getPatientIds,
  archivePatients,
  unarchivePatients,
  deletePatients,
  type PatientsView,
} from "@/lib/actions/patients"
import { lastActivity } from "@/lib/patient-activity"
import { toast } from "sonner"

const PATIENTS_PAGE_SIZE = 25

type Program = {
  id: string
  name: string
  status: string
  start_date: string
  end_date: string | null
}

type Patient = {
  id: string
  first_name: string
  last_name: string
  birth_year: number | null
  gender: string | null
  access_code: string
  last_seen_at: string | null
  last_visit_at?: string | null
  created_at: string
  archived_at: string | null
  patient_programs: Program[]
}

interface PatientsListProps {
  patients: Patient[]
  view: PatientsView
  search: string
  page: number
  count: number
}

function getActiveProgram(programs: Program[]) {
  return programs.find((p) => p.status === "active") ?? programs[0] ?? null
}

export function PatientsList({
  patients,
  view,
  search,
  page,
  count,
}: PatientsListProps) {
  const router = useRouter()
  const pathname = usePathname()
  const [localSearch, setLocalSearch] = useState(search)
  const [list, setList] = useState(patients)
  const [listCount, setListCount] = useState(count)
  const [listPage, setListPage] = useState(page)
  const [isPending, setIsPending] = useState(false)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const [loadingId, setLoadingId] = useState<string | null>(null)
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [bulkBusy, setBulkBusy] = useState(false)
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const isArchived = view === "archived"
  // Monotonic sequence number — only the most recently dispatched fetch is allowed
  // to apply its results, so a slower older request can never clobber a newer one.
  const requestSeq = useRef(0)

  const listTotalPages = Math.max(1, Math.ceil(listCount / PATIENTS_PAGE_SIZE))

  /** Build a URL for this page preserving the archiwum flag (for shareable/bookmarkable links only) */
  function buildUrl({ q, strona }: { q?: string; strona?: number }) {
    const params = new URLSearchParams()
    if (view === "archived") params.set("archiwum", "1")
    if (view === "inactive") params.set("nieaktywni", "1")
    const finalQ = q !== undefined ? q : localSearch
    if (finalQ.trim()) params.set("q", finalQ.trim())
    const finalPage = strona !== undefined ? strona : listPage
    if (finalPage > 0) params.set("strona", String(finalPage))
    const qs = params.toString()
    return qs ? `${pathname}?${qs}` : pathname
  }

  async function runSearch(q: string, pg: number) {
    const seq = ++requestSeq.current
    setIsPending(true)
    try {
      const result = await getPatients({ view, page: pg, search: q })
      if (seq !== requestSeq.current) return // a newer request already superseded this one
      setList(result.data)
      setListCount(result.count)
      setListPage(pg)
      router.replace(buildUrl({ q, strona: pg }), { scroll: false })
    } finally {
      if (seq === requestSeq.current) setIsPending(false)
    }
  }

  function handleSearchChange(value: string) {
    setLocalSearch(value)
    setSelected(new Set())
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => {
      runSearch(value, 0)
    }, 220)
  }

  function clearSearch() {
    setLocalSearch("")
    setSelected(new Set())
    if (debounceRef.current) clearTimeout(debounceRef.current)
    runSearch("", 0)
  }

  function goToPage(pg: number) {
    runSearch(localSearch, pg)
  }

  async function handleDelete(id: string) {
    setLoadingId(id)
    try {
      await deletePatient(id)
      toast.success("Pacjent usunięty")
      router.refresh()
    } catch {
      toast.error("Nie udało się usunąć pacjenta")
    } finally {
      setLoadingId(null)
      setConfirmDeleteId(null)
    }
  }

  async function handleUnarchive(id: string) {
    setLoadingId(id)
    try {
      await unarchivePatient(id)
      toast.success("Pacjent przywrócony")
      router.refresh()
    } catch {
      toast.error("Nie udało się przywrócić pacjenta")
    } finally {
      setLoadingId(null)
    }
  }

  // ─── Zaznaczanie i akcje grupowe ─────────────────────────────────────────────
  const pageIds = list.map((p) => p.id)
  const allOnPageSelected = pageIds.length > 0 && pageIds.every((id) => selected.has(id))

  function toggle(id: string) {
    setConfirmBulkDelete(false)
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  function togglePage() {
    setConfirmBulkDelete(false)
    setSelected((prev) => {
      const next = new Set(prev)
      if (allOnPageSelected) pageIds.forEach((id) => next.delete(id))
      else pageIds.forEach((id) => next.add(id))
      return next
    })
  }

  async function selectAllMatching() {
    setBulkBusy(true)
    try {
      setSelected(new Set(await getPatientIds({ view, search: localSearch })))
    } finally {
      setBulkBusy(false)
    }
  }

  async function runBulk(kind: "archive" | "unarchive" | "delete") {
    const ids = [...selected]
    if (ids.length === 0) return
    if (kind === "delete" && !confirmBulkDelete) {
      setConfirmBulkDelete(true)
      return
    }
    setBulkBusy(true)
    try {
      const fn = kind === "archive" ? archivePatients : kind === "unarchive" ? unarchivePatients : deletePatients
      const n = await fn(ids)
      const label = kind === "archive" ? "Zarchiwizowano" : kind === "unarchive" ? "Przywrócono" : "Usunięto"
      toast.success(`${label}: ${n} ${n === 1 ? "pacjent" : "pacjentów"}`)
      setSelected(new Set())
      setConfirmBulkDelete(false)
      // Ta sama strona mogła się opróżnić — wracamy na stronę, która jeszcze istnieje
      const remaining = Math.max(0, listCount - n)
      const lastPage = Math.max(0, Math.ceil(remaining / PATIENTS_PAGE_SIZE) - 1)
      await runSearch(localSearch, Math.min(listPage, lastPage))
      router.refresh()
    } catch {
      toast.error("Nie udało się wykonać operacji")
    } finally {
      setBulkBusy(false)
    }
  }

  function renderCheckbox(id: string) {
    return (
      <span
        role="checkbox"
        aria-checked={selected.has(id)}
        tabIndex={0}
        onClick={(e) => {
          // Wiersz jest linkiem do pacjenta — kliknięcie w checkbox nie może w niego wchodzić
          e.preventDefault()
          e.stopPropagation()
          toggle(id)
        }}
        onKeyDown={(e) => {
          if (e.key === " " || e.key === "Enter") {
            e.preventDefault()
            e.stopPropagation()
            toggle(id)
          }
        }}
        className="flex justify-center cursor-pointer"
      >
        <input
          type="checkbox"
          readOnly
          tabIndex={-1}
          checked={selected.has(id)}
          className="h-4 w-4 rounded border-gray-300 accent-navy-600 pointer-events-none"
        />
      </span>
    )
  }

  return (
    <div className="space-y-4">
      {/* Search */}
      <div className="relative max-w-sm">
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input
          value={localSearch}
          onChange={(e) => handleSearchChange(e.target.value)}
          placeholder="Szukaj pacjentów..."
          className="w-full h-9 pl-9 pr-8 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-navy-400 bg-white"
        />
        {localSearch && (
          <button
            onClick={clearSearch}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
          >
            <X size={13} />
          </button>
        )}
      </div>

      {/* Akcje grupowe */}
      {selected.size > 0 && (
        <div className="flex flex-wrap items-center gap-2 px-4 py-2.5 rounded-xl border border-navy-100 bg-navy-50 text-sm">
          <span className="font-medium text-navy-700">
            Zaznaczono: {selected.size}
          </span>
          {selected.size < listCount && (
            <button
              onClick={selectAllMatching}
              disabled={bulkBusy}
              className="text-navy-600 hover:underline disabled:opacity-50"
            >
              Zaznacz wszystkich ({listCount})
            </button>
          )}
          <button
            onClick={() => { setSelected(new Set()); setConfirmBulkDelete(false) }}
            disabled={bulkBusy}
            className="text-gray-500 hover:text-gray-700"
          >
            Odznacz
          </button>

          <div className="ml-auto flex items-center gap-2">
            {bulkBusy && <Loader2 size={14} className="animate-spin text-navy-600" />}
            {view !== "archived" && (
              <button
                onClick={() => runBulk("archive")}
                disabled={bulkBusy}
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-gray-200 bg-white text-gray-700 hover:bg-gray-50 disabled:opacity-50"
              >
                <Archive size={13} />
                Archiwizuj
              </button>
            )}
            {view === "archived" && (
              <button
                onClick={() => runBulk("unarchive")}
                disabled={bulkBusy}
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-gray-200 bg-white text-gray-700 hover:bg-gray-50 disabled:opacity-50"
              >
                <RotateCcw size={13} />
                Przywróć
              </button>
            )}
            {view !== "all" && (
              <button
                onClick={() => runBulk("delete")}
                disabled={bulkBusy}
                className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-sm font-medium disabled:opacity-50 ${
                  confirmBulkDelete
                    ? "bg-red-500 hover:bg-red-600 text-white"
                    : "border border-gray-200 bg-white text-red-600 hover:bg-red-50"
                }`}
              >
                <Trash2 size={13} />
                {confirmBulkDelete
                  ? `Usuń bezpowrotnie (${selected.size}) — z programami i historią`
                  : "Usuń"}
              </button>
            )}
          </div>
        </div>
      )}

      <div
        className={`bg-white rounded-xl border border-gray-200 overflow-hidden transition-opacity duration-150 ${
          isPending ? "opacity-60" : "opacity-100"
        }`}
      >
        {/* Table header */}
        <div
          className={`grid gap-x-3 sm:gap-4 px-4 sm:px-5 py-3 border-b border-gray-100 text-xs font-medium text-gray-500 uppercase tracking-wide ${
            isArchived ? "grid-cols-[28px_1fr_auto] sm:grid-cols-[40px_1fr_120px_auto]" : "grid-cols-[28px_1fr] sm:grid-cols-[40px_1fr_120px_1fr]"
          }`}
        >
          <div className="flex justify-center">
            <input
              type="checkbox"
              aria-label="Zaznacz wszystkich na stronie"
              checked={allOnPageSelected}
              onChange={togglePage}
              className="h-4 w-4 rounded border-gray-300 accent-navy-600 cursor-pointer"
            />
          </div>
          <div>Pacjent</div>
          <div className="hidden sm:block">Rok ur.</div>
          <div className={isArchived ? "" : "hidden sm:block"}>{isArchived ? "Akcje" : "Aktywny program"}</div>
        </div>

        {/* Rows */}
        {list.length === 0 ? (
          <div className="py-10 text-center text-sm text-gray-400">
            {localSearch
              ? `Brak wyników dla "${localSearch}"`
              : view === "inactive"
                ? "Brak nieaktywnych pacjentów"
                : "Brak pacjentów"}
          </div>
        ) : (
          list.map((patient) => {
            const activeProgram = getActiveProgram(patient.patient_programs)
            const endDate = activeProgram?.end_date ? new Date(activeProgram.end_date) : null
            const isConfirming = confirmDeleteId === patient.id
            const isLoading = loadingId === patient.id

            const rowContent = (
              <>
                {renderCheckbox(patient.id)}

                <div>
                  <span className="text-sm font-medium text-gray-900">
                    {patient.first_name}{" "}
                    <span className="font-semibold">{patient.last_name}</span>
                  </span>
                  {view === "inactive" ? (
                    <p className="text-xs text-gray-400 mt-0.5">
                      Ostatnia aktywność{" "}
                      {formatDistanceToNow(lastActivity(patient), { addSuffix: true, locale: pl })}
                    </p>
                  ) : patient.last_visit_at ? (
                    <p className="text-xs text-gray-400 mt-0.5">
                      Wizyta{" "}
                      {new Date(patient.last_visit_at).toLocaleDateString("pl-PL", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </p>
                  ) : patient.last_seen_at ? (
                    <p className="text-xs text-gray-400 mt-0.5">
                      Ostatnio widziany{" "}
                      {formatDistanceToNow(new Date(patient.last_seen_at), {
                        addSuffix: true,
                        locale: pl,
                      })}
                    </p>
                  ) : null}
                </div>

                <div className="hidden sm:block text-sm text-gray-600">{patient.birth_year ?? "—"}</div>
              </>
            )

            if (isArchived) {
              return (
                <div
                  key={patient.id}
                  className={`grid grid-cols-[28px_1fr_auto] sm:grid-cols-[40px_1fr_120px_auto] gap-x-3 sm:gap-4 px-4 sm:px-5 py-3.5 border-b border-gray-50 items-center last:border-0 transition-colors ${
                    isConfirming ? "bg-red-50" : selected.has(patient.id) ? "bg-navy-50/50" : ""
                  }`}
                >
                  {rowContent}
                  <div className="flex items-center gap-1.5 justify-end">
                    {isConfirming ? (
                      <>
                        <button
                          onClick={() => setConfirmDeleteId(null)}
                          disabled={isLoading}
                          className="h-7 px-2 rounded-lg bg-white border border-gray-200 text-xs text-gray-600 hover:bg-gray-50"
                        >
                          Anuluj
                        </button>
                        <button
                          onClick={() => handleDelete(patient.id)}
                          disabled={isLoading}
                          className="h-7 px-2.5 rounded-lg bg-red-500 hover:bg-red-600 text-white text-xs font-medium disabled:opacity-50"
                        >
                          {isLoading ? "..." : "Usuń bezpowrotnie"}
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          onClick={() => handleUnarchive(patient.id)}
                          disabled={isLoading}
                          title="Przywróć pacjenta"
                          className="p-1.5 rounded-lg border border-gray-200 text-gray-400 hover:text-navy-600 hover:border-navy-300 transition-colors disabled:opacity-50"
                        >
                          <RotateCcw size={13} />
                        </button>
                        <button
                          onClick={() => setConfirmDeleteId(patient.id)}
                          title="Usuń pacjenta"
                          className="p-1.5 rounded-lg border border-gray-200 text-gray-400 hover:text-red-500 hover:border-red-300 transition-colors"
                        >
                          <Trash2 size={13} />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              )
            }

            return (
              <Link
                key={patient.id}
                href={`/pacjenci/${patient.id}`}
                prefetch={false}
                className={`grid grid-cols-[28px_1fr] sm:grid-cols-[40px_1fr_120px_1fr] gap-x-3 gap-y-1 sm:gap-4 px-4 sm:px-5 py-3.5 border-b border-gray-50 hover:bg-gray-50 transition-colors items-center last:border-0 ${
                  selected.has(patient.id) ? "bg-navy-50/50" : ""
                }`}
              >
                {rowContent}

                <div className="col-start-2 sm:col-start-auto min-w-0">
                  {activeProgram ? (
                    <div>
                      <p className="text-sm text-navy-600 font-medium leading-tight">
                        {activeProgram.name}
                      </p>
                      {endDate && (
                        <p className="text-xs text-gray-400 mt-0.5">
                          kończy się{" "}
                          {endDate.toLocaleDateString("pl-PL", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                        </p>
                      )}
                    </div>
                  ) : (
                    <span className="text-sm text-gray-400">Brak programu</span>
                  )}
                </div>
              </Link>
            )
          })
        )}
      </div>

      {/* Pagination */}
      {listTotalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-xs text-gray-500">
            Strona {listPage + 1} z {listTotalPages} · {listCount} pacjentów łącznie
          </p>
          <div className="flex items-center gap-1.5">
            {listPage > 0 ? (
              <button
                onClick={() => goToPage(listPage - 1)}
                disabled={isPending}
                className="h-8 w-8 rounded-lg border border-gray-200 flex items-center justify-center text-gray-600 hover:bg-gray-50 transition-colors disabled:opacity-50"
              >
                <ChevronLeft size={15} />
              </button>
            ) : (
              <span className="h-8 w-8 rounded-lg border border-gray-100 flex items-center justify-center text-gray-300 cursor-not-allowed">
                <ChevronLeft size={15} />
              </span>
            )}
            {listPage + 1 < listTotalPages ? (
              <button
                onClick={() => goToPage(listPage + 1)}
                disabled={isPending}
                className="h-8 w-8 rounded-lg border border-gray-200 flex items-center justify-center text-gray-600 hover:bg-gray-50 transition-colors disabled:opacity-50"
              >
                <ChevronRight size={15} />
              </button>
            ) : (
              <span className="h-8 w-8 rounded-lg border border-gray-100 flex items-center justify-center text-gray-300 cursor-not-allowed">
                <ChevronRight size={15} />
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
