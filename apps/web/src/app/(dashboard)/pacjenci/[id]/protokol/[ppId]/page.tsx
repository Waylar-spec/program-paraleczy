import { notFound } from "next/navigation"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import { getPatientProtocolDetail } from "@/lib/actions/protocol-progress"
import { ProtocolProgressView } from "@/components/protocols/ProtocolProgressView"

export default async function PatientProtocolProgressPage({
  params,
}: {
  params: Promise<{ id: string; ppId: string }>
}) {
  const { id, ppId } = await params
  const detail = await getPatientProtocolDetail(ppId)
  if (!detail || detail.patient.id !== id) notFound()

  const { patient, progress } = detail

  return (
    <div className="space-y-5 max-w-5xl">
      <Link
        href={`/pacjenci/${id}`}
        prefetch={false}
        className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 transition-colors"
      >
        <ArrowLeft size={14} />
        {patient.first_name} {patient.last_name}
      </Link>

      <div>
        <p className="text-xs font-medium text-gray-400 uppercase tracking-wide">Protokół rehabilitacyjny</p>
        <h1 className="text-2xl font-semibold text-gray-900 mt-0.5">{progress.customName || progress.protocolName}</h1>
        {progress.customName && progress.customName !== progress.protocolName && (
          <p className="text-sm text-gray-500 mt-0.5">{progress.protocolName}</p>
        )}
      </div>

      <ProtocolProgressView progress={progress} notes={detail.notes} notesAvailable={detail.notesAvailable} />
    </div>
  )
}
