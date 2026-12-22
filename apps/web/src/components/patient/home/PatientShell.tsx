/** Rama portalu pacjenta: szare tło (karty są białe) i miejsce na dolny pasek (telefon) albo menu z boku (komputer).
 * --nav i --side mówią przyklejonym paskom, ile miejsca zajmuje menu. */
export function PatientShell({ children }: { children: React.ReactNode }) {
  return <div className="min-h-screen bg-gray-50 pb-[calc(4rem+env(safe-area-inset-bottom))] lg:flow-root [--nav:calc(3.5rem+env(safe-area-inset-bottom))] lg:pb-0 lg:pl-60 lg:[--nav:0px] lg:[--side:15rem]">{children}</div>
}
