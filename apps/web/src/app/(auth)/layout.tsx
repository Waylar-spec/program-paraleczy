/** Logowanie w tym samym ciemnym motywie co panel terapeuty (globals.css). */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return <div className="clinician-dark min-h-screen bg-background text-foreground">{children}</div>
}
