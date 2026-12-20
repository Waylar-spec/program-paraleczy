/** Krótkie wejście marki przed treningiem (~1,5 s): logo Para Leczy wyskakuje z
 * pierścieniem, potem plansza się rozpływa i odsłania plan. Nie blokuje kliknięć. */
export function BrandSplash() {
  return (
    <div className="pl-splash pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#0d0f1a]" aria-hidden>
      <div className="relative flex items-center justify-center">
        <span className="pl-ring absolute h-28 w-28 rounded-full border-2 border-[#2d6ae0]" />
        <span className="pl-ring absolute h-28 w-28 rounded-full border border-[#2d6ae0]/60" style={{ animationDelay: ".25s" }} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo.png" alt="" className="pl-logo-in relative h-24 w-24" />
      </div>
      <p className="pl-word-in font-brand mt-5 text-[22px] font-semibold text-white">Para Leczy</p>
    </div>
  )
}
