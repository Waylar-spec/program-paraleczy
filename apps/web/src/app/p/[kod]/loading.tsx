// Szkielet panelu pacjenta — ciemny jak ekran startowy i programu (Fizjofy),
// żeby przy wolnym internecie nie mignął jasny ekran.
export default function PatientPortalLoading() {
  return (
    <div className="fixed inset-0 z-20 bg-[#150d0c]" aria-busy="true" aria-label="Wczytywanie">
      <div className="max-w-[480px] mx-auto px-5 pt-8 space-y-6 animate-pulse">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-full bg-white/[0.06]" />
          <div className="flex-1 space-y-2">
            <div className="h-5 w-40 rounded bg-white/[0.08]" />
            <div className="h-3 w-28 rounded bg-white/[0.05]" />
          </div>
        </div>
        <div className="h-40 rounded-[18px] bg-[#1A1A1A]" />
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="rounded-[14px] bg-[#161616] p-4 space-y-3">
            <div className="h-4 w-2/3 rounded bg-white/[0.08]" />
            <div className="h-3 w-1/3 rounded bg-white/[0.05]" />
          </div>
        ))}
      </div>
    </div>
  )
}
