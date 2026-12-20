import { PatientBottomNav } from "@/components/patient/PatientBottomNav"
import { PatientShell } from "@/components/patient/home/PatientShell"
import { PatientChatHead } from "@/components/patient/PatientChatHead"

export default async function KodLayout({
  children,
}: {
  children: React.ReactNode
  params: Promise<{ kod: string }>
}) {
  return (
    <>
      <PatientShell>{children}</PatientShell>
      <PatientBottomNav />
      <PatientChatHead />
    </>
  )
}
