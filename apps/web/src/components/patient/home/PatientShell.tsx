/** Rama portalu pacjenta: białe tło i miejsce na dolny pasek (telefon) albo menu z boku (komputer). */
export function PatientShell({ children }: { children: React.ReactNode }) {
  return <div className="min-h-screen bg-white pb-16 lg:pb-0 lg:pl-60">{children}</div>
}
