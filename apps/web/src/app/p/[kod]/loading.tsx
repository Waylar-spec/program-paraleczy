// Ekran ładowania portalu pacjenta: logo Para Leczy z pulsującymi pierścieniami.
// Pokazuje się tylko, gdy strona naprawdę czeka na dane (Next.js loading state) —
// nic nie jest sztucznie spowalniane. Wchodzi z opóźnieniem 0,2 s, więc przy
// szybkim łączu w ogóle nie mignie. Ciemne tło, żeby nie błysnął jasny ekran.
export default function PatientPortalLoading() {
  return (
    <div className="fixed inset-0 z-20 flex items-center justify-center bg-[#0d0f1a]" aria-busy="true" aria-label="Wczytywanie">
      <div className="pl-loader-in flex flex-col items-center">
        <div className="relative flex h-24 w-24 items-center justify-center">
          <span className="pl-ring-loop absolute h-20 w-20 rounded-full border-2 border-[#2d6ae0]" />
          <span className="pl-ring-loop absolute h-20 w-20 rounded-full border border-[#2d6ae0]/60" style={{ animationDelay: ".7s" }} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.png" alt="" className="pl-breathe relative h-16 w-16" />
        </div>
        <p className="font-brand mt-4 text-[17px] font-semibold text-white/90">Para Leczy</p>
      </div>
    </div>
  )
}
