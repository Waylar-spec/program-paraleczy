import type { Metadata } from "next"

export const metadata: Metadata = {
  manifest: "/panel.webmanifest",
  appleWebApp: { title: "PL Panel", statusBarStyle: "default" },
}

/** Logowanie w tych samych kolorach co panel terapeuty (globals.css). */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-screen bg-gray-50 text-foreground">{children}</div>
}
