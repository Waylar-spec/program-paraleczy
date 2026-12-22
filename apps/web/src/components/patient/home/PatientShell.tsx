/** Rama portalu pacjenta: białe tło i miejsce na dolny pasek (telefon) albo menu z boku (komputer).
 * --nav i --side mówią przyklejonym paskom, ile miejsca zajmuje menu. */
export function PatientShell({ children }: { children: React.ReactNode }) {
  return <div className="min-h-screen bg-white pb-16 [--nav:3.5rem] lg:pb-0 lg:pl-60 lg:[--nav:0px] lg:[--side:15rem]">{children}</div>
}
