import Link from "next/link"
import { Users } from "lucide-react"
import { getPatients, type PatientsView } from "@/lib/actions/patients"
import { INACTIVE_MONTHS } from "@/lib/patient-activity"
import { NewPatientModal } from "@/components/patients/NewPatientModal"
import { PatientsList } from "@/components/patients/PatientsList"

export default async function PacjenciPage({
  searchParams,
}: {
  searchParams: Promise<{ archiwum?: string; nieaktywni?: string; q?: string; strona?: string }>
}) {
  const { archiwum, nieaktywni, q, strona } = await searchParams
  const view: PatientsView = archiwum === "1" ? "archived" : nieaktywni === "1" ? "inactive" : "all"
  const archived = view === "archived"
  const page = Math.max(0, parseInt(strona ?? "0") || 0)
  const search = q ?? ""

  const { data: patients, count } = await getPatients({ view, page, search })

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Pacjenci</h1>
          <p className="text-sm text-gray-500 mt-1">
            {count > 0
              ? `${count} ${count === 1 ? "pacjent" : "pacjentów"}`
              : "Zarządzaj swoimi pacjentami i ich programami"}
          </p>
        </div>
        <NewPatientModal />
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-gray-200 overflow-x-auto">
        {([
          { key: "all", href: "/pacjenci", label: "Wszyscy" },
          { key: "inactive", href: "/pacjenci?nieaktywni=1", label: `Nieaktywni ${INACTIVE_MONTHS}+ mies.` },
          { key: "archived", href: "/pacjenci?archiwum=1", label: "Archiwum" },
        ] as const).map((tab) => (
          <Link
            key={tab.key}
            href={tab.href}
            prefetch={false}
            className={`px-3 sm:px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors whitespace-nowrap ${
              view === tab.key
                ? "border-navy-500 text-navy-600"
                : "border-transparent text-gray-500 hover:text-gray-700"
            }`}
          >
            {tab.label}
          </Link>
        ))}
      </div>

      {/* List or empty state */}
      {patients.length > 0 || search ? (
        <PatientsList
          key={view}
          patients={patients}
          view={view}
          search={search}
          page={page}
          count={count}
        />
      ) : (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <div className="w-16 h-16 rounded-full bg-navy-50 flex items-center justify-center mb-4">
            <Users size={28} className="text-navy-500" />
          </div>
          <h2 className="text-lg font-medium text-gray-900 mb-2">
            {archived
              ? "Brak zarchiwizowanych pacjentów"
              : view === "inactive"
                ? "Brak nieaktywnych pacjentów"
                : "Brak pacjentów"}
          </h2>
          <p className="text-sm text-gray-500 mb-6 max-w-sm">
            {archived
              ? "Zarchiwizowani pacjenci pojawią się tutaj."
              : view === "inactive"
                ? `Tu trafiają pacjenci bez wizyty, programu i logowania od ${INACTIVE_MONTHS} miesięcy.`
                : "Dodaj pierwszego pacjenta i przypisz mu program ćwiczeń."}
          </p>
          {view === "all" && <NewPatientModal />}
        </div>
      )}
    </div>
  )
}
