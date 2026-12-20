import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { Topbar } from "@/components/layout/Topbar"
import { NotesWidget } from "@/components/layout/NotesWidget"
import { ChatDock } from "@/components/chat/ChatDock"
import { Toaster } from "@/components/ui/sonner"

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
    <div className="clinician-dark min-h-screen bg-background text-foreground">
      <Topbar userName={displayName} />
      <div className="md:pl-60">
      <main className="max-w-7xl mx-auto px-4 md:px-6 py-4 md:py-6 pb-24 md:pb-6">
        {children}
      </main>
      </div>
      <Toaster richColors position="top-right" />
      <NotesWidget />
      <ChatDock />
    </div>
  )
}
