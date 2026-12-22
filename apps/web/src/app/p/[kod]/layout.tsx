import type { Metadata } from "next"
import { RememberCode } from "@/components/app/RememberCode"
import { PatientBottomNav } from "@/components/patient/PatientBottomNav"
import { PatientShell } from "@/components/patient/home/PatientShell"
import { PatientChatHead } from "@/components/patient/PatientChatHead"

type Props = { children: React.ReactNode; params: Promise<{ kod: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { manifest: `/p/${(await params).kod}/app.webmanifest` }
}

export default async function KodLayout({ children, params }: Props) {
  return (
    <>
      <RememberCode kod={(await params).kod.toUpperCase()} />
      <PatientShell>{children}</PatientShell>
      <PatientBottomNav />
      <PatientChatHead />
    </>
  )
}
