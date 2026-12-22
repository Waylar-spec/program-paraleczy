import { notFound } from "next/navigation"
import Link from "next/link"
import { ArrowLeft, MessageCircle } from "lucide-react"
import { getPatient } from "@/lib/actions/patients"
import { getProtocols, getPatientProtocols } from "@/lib/actions/protocols"
import { getSurveys, getPatientSurveys, getPatientSurveyResponses } from "@/lib/actions/surveys"
import { getPatientSupplements, getSupplements } from "@/lib/actions/supplements"
import { AssignProgramModal } from "@/components/patients/AssignProgramModal"
import { AssignProtocolModal } from "@/components/protocols/AssignProtocolModal"
import { PatientProtocolCard } from "@/components/protocols/PatientProtocolCard"
import { PatientAdherenceSection } from "@/components/analytics/adherence/PatientAdherenceSection"
import { OutcomesPanel } from "@/components/analytics/outcomes/OutcomesSection"
import { PatientProgramsSection } from "@/components/patients/PatientProgramsSection"
import { PatientArchiveButton } from "@/components/patients/PatientArchiveButton"
import { EditPatientModal } from "@/components/patients/EditPatientModal"
import { CopyPatientLink } from "@/components/patients/CopyPatientLink"
import { SendProgramLinkButtons } from "@/components/patients/SendProgramLinkButtons"
import { AssignSurveyModal } from "@/components/surveys/AssignSurveyModal"
import { PatientSurveysSection } from "@/components/surveys/PatientSurveysSection"
import { PatientSupplementsSection } from "@/components/supplements/PatientSupplementsSection"
import { PrescribeSupplementModal } from "@/components/supplements/PrescribeSupplementModal"
import { PatientFeedbackSection } from "@/components/feedback/PatientFeedbackSection"
import { PatientReportMenu } from "@/components/reports/PatientReportMenu"
import { ProfileSection } from "@/components/patients/ProfileSection"
import { plural } from "@/components/analytics/adherence/format"
import { loadPendingEasierRequests } from "@/lib/phase-requests"
import { loadProgramMinutes } from "@/lib/program-minutes"

export default async function PatientPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const [patient, protocols, patientProtocols, surveys, patientSurveys, surveyResponses, patientSupplements, allSupplements] = await Promise.all([
    getPatient(id),
    getProtocols(),
    getPatientProtocols(id),
    getSurveys(),
    getPatientSurveys(id),
    getPatientSurveyResponses(id),
    getPatientSupplements(id),
    getSupplements(),
  ])

  if (!patient) notFound()
  const [easierRequests, programMinutes] = await Promise.all([
    loadPendingEasierRequests([id]).catch(() => []),
    loadProgramMinutes((patient.patient_programs ?? []).map((p: { id: string }) => p.id)).catch(() => ({})),
  ])

  const unfilled = patientSurveys.filter((s) => !s.last_response_at).length
  const surveysSummary =
    patientSurveys.length === 0
      ? "Brak przypisanych kwestionariuszy"
      : `${patientSurveys.length} ${plural(patientSurveys.length, "przypisany", "przypisane", "przypisanych")}, ${unfilled === 0 ? "wszystkie wypełnione" : `${unfilled} bez odpowiedzi`}`

  const fullName = `${patient.first_name} ${patient.last_name}`

  return (
    <div className="space-y-6">
      {/* Back */}
      <Link
        href="/pacjenci"
        prefetch={false}
        className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 transition-colors"
      >
        <ArrowLeft size={14} />
        Wszyscy pacjenci
      </Link>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div>
          <h1 className="text-[36px] font-semibold leading-[1.1] text-gray-900">
            {fullName}
            {patient.birth_year && (
              <span className="text-gray-400 font-normal ml-2">({patient.birth_year})</span>
            )}
          </h1>
          {patient.last_seen_at ? (
            <p className="text-sm text-gray-500 mt-1">
              Ostatnio widziany: {new Date(patient.last_seen_at).toLocaleDateString("pl-PL")}
            </p>
          ) : (
            <p className="text-sm text-gray-400 mt-1">Jeszcze nie otwierał aplikacji</p>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 flex-wrap">
          <Link
            href={`/komunikacja/${id}`}
            prefetch={false}
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-full border border-gray-300 bg-white text-gray-600 hover:bg-gray-50 hover:text-navy-600 transition-colors text-sm"
            title="Wyślij wiadomość"
          >
            <MessageCircle size={16} />
            <span className="hidden sm:inline">Wiadomość</span>
          </Link>
          <PatientReportMenu patientId={id} />
          <AssignProgramModal patientId={id} />
          <EditPatientModal patient={patient} />
          <PatientArchiveButton patientId={id} />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 lg:gap-6">
        {/* Main */}
        <div className="lg:col-span-2 space-y-4 lg:space-y-6 min-w-0">
          {/* Protokoły rehabilitacyjne */}
          <div className="rounded-[20px] bg-white p-5 md:p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-[19px] font-semibold text-gray-900">Protokoły rehabilitacyjne</h2>
              <AssignProtocolModal patientId={id} protocols={protocols} />
            </div>
            {patientProtocols.length > 0 ? (
              <div className="space-y-3">
                {patientProtocols.map((pp) => (
                  <PatientProtocolCard key={pp.id} patientProtocol={pp} patientId={id} easierRequest={easierRequests.find((r) => r.patientProtocolId === pp.id) ?? null} />
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-gray-400">
                <p className="text-sm">Brak przypisanych protokołów</p>
              </div>
            )}
          </div>

          {/* Programy ćwiczeń */}
          <div className="rounded-[20px] bg-white p-5 md:p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-[19px] font-semibold text-gray-900">Programy ćwiczeń</h2>
              <AssignProgramModal patientId={id} />
            </div>

            <PatientProgramsSection
              programs={patient.patient_programs ?? []}
              patientId={id}
              minutes={programMinutes}
            />
          </div>

          {/* Reszta zwinięta: tytuł z krótkim podsumowaniem, szczegóły po kliknięciu */}
          <div className="divide-y divide-gray-200 rounded-[20px] bg-white px-5 md:px-6">
            {/* Współpraca z programem (adherencja) */}
            <PatientAdherenceSection patientId={id} />

            {/* Miary wyników: ból (VAS) + kwestionariusze w czasie */}
            <OutcomesPanel patientId={id} />

            {/* Informacja zwrotna po sesjach */}
            <PatientFeedbackSection patientId={id} />

            {/* Kwestionariusze */}
            <ProfileSection
              title="Kwestionariusze"
              summary={surveysSummary}
              action={
                <AssignSurveyModal
                  patientId={id}
                  surveys={surveys}
                  programs={(patient.patient_programs ?? []).map((p: { id: string; name: string }) => ({ id: p.id, name: p.name }))}
                />
              }
            >
              <PatientSurveysSection
                assignments={patientSurveys}
                responses={surveyResponses}
                email={patient.email}
                phone={patient.phone}
              />
            </ProfileSection>

            {/* Suplementy */}
            <ProfileSection
              title="Suplementacja"
              summary={
                patientSupplements.length > 0
                  ? `${patientSupplements.length} ${plural(patientSupplements.length, "przepisany suplement", "przepisane suplementy", "przepisanych suplementów")}`
                  : "Brak przepisanych suplementów"
              }
              action={
                <PrescribeSupplementModal
                  patientId={id}
                  supplements={allSupplements}
                  prescribedIds={patientSupplements.map((ps) => ps.supplement_id)}
                />
              }
            >
              <PatientSupplementsSection
                supplements={patientSupplements}
                patientId={id}
              />
            </ProfileSection>
          </div>
        </div>

        {/* Sidebar — dane pacjenta */}
        <div className="space-y-4">
          {/* Dostęp */}
          <div className="rounded-[20px] bg-white p-5">
            <h3 className="text-[17px] font-semibold text-gray-900 mb-3">Dostęp pacjenta</h3>
            <div className="space-y-2">
              <div>
                <p className="text-xs text-gray-500 mb-1">Kod dostępu</p>
                <div className="flex items-center gap-2">
                  <code className="font-brand text-[20px] font-semibold tracking-[0.08em] text-gray-900">
                    {patient.access_code}
                  </code>
                  <div className="flex items-center gap-0.5">
                    <CopyPatientLink accessCode={patient.access_code} />
                    <SendProgramLinkButtons
                      patientId={id}
                      email={patient.email}
                      phone={patient.phone}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Dane kontaktowe */}
          <div className="rounded-[20px] bg-white p-5">
            <h3 className="text-[17px] font-semibold text-gray-900 mb-3">Dane kontaktowe</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between gap-4">
                <span className="text-gray-500">E-mail</span>
                <span className="min-w-0 break-all text-right text-gray-900">{patient.email || "—"}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-gray-500">Telefon</span>
                <span className="text-gray-900">{patient.phone || "—"}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-gray-500">Rok ur.</span>
                <span className="text-gray-900">{patient.birth_year || "—"}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-gray-500">Płeć</span>
                <span className="text-gray-900">
                  {patient.gender === "male" ? "Mężczyzna" : patient.gender === "female" ? "Kobieta" : "—"}
                </span>
              </div>
            </div>
          </div>

          {/* Notatki */}
          {patient.notes && (
            <div className="rounded-[20px] bg-white p-5">
              <h3 className="text-[17px] font-semibold text-gray-900 mb-2">Notatki</h3>
              <p className="text-sm text-gray-600 leading-relaxed">{patient.notes}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
