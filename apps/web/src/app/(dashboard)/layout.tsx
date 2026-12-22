import type { Metadata, Viewport } from "next"
import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { Topbar } from "@/components/layout/Topbar"
import { NotesWidget } from "@/components/layout/NotesWidget"
import { ChatDock } from "@/components/chat/ChatDock"
import { Toaster } from "@/components/ui/sonner"

export const metadata: Metadata = {
  manifest: "/panel.webmanifest",
  appleWebApp: { title: "PL Panel", statusBarStyle: "default" },
}

// Pasek stanu telefonu w kolorze górnego paska panelu
export const viewport: Viewport = { themeColor: "#FFFFFF" }

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()
  const { data: { session } } = await supabase.auth.getSession()
  const user = session?.user

  if (!user) redirect("/login")

  const displayName = user.user_metadata?.full_name ?? user.email ?? "Klinicysta"

  return (
    <div className="min-h-screen bg-gray-50 text-foreground">
      <Topbar userName={displayName} />
      <div className="md:pl-60">
      <main className="max-w-7xl mx-auto px-4 md:px-10 py-6 md:py-10 pb-[calc(6rem+env(safe-area-inset-bottom))] md:pb-24">
        {children}
      </main>
      </div>
      <Toaster richColors position="top-right" />
      <NotesWidget />
      <ChatDock />
    </div>
  )
}
