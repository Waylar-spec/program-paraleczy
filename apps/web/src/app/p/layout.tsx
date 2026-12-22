import type { Metadata } from "next"
import { Toaster } from "@/components/ui/sonner"

export const metadata: Metadata = {
  manifest: "/p/app.webmanifest",
  appleWebApp: { title: "Para Leczy", statusBarStyle: "default" },
}

export default function PatientLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-gray-50">
      {children}
      <Toaster richColors position="top-center" />
    </div>
  )
}
