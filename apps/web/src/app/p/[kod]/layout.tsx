import { DM_Sans, Outfit } from "next/font/google"
import { PatientBottomNav } from "@/components/patient/PatientBottomNav"
import { PatientShell } from "@/components/patient/home/PatientShell"
import { PatientChatHead } from "@/components/patient/PatientChatHead"

// Czcionki marki Para Leczy — te same co na paraleczy.pl (BRAND.md): Outfit w nagłówkach, DM Sans w tekście.
const outfit = Outfit({ subsets: ["latin", "latin-ext"], weight: ["500", "600", "700"], variable: "--font-outfit" })
const dmSans = DM_Sans({ subsets: ["latin", "latin-ext"], weight: ["400", "500", "600", "700"], variable: "--font-dmsans" })

export default async function KodLayout({
  children,
}: {
  children: React.ReactNode
  params: Promise<{ kod: string }>
}) {
  return (
    <div className={`${outfit.variable} ${dmSans.variable} patient-brand`}>
      <PatientShell>{children}</PatientShell>
      <PatientBottomNav />
      <PatientChatHead />
    </div>
  )
}
