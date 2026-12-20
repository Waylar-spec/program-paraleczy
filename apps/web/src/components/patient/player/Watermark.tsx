/** Para Leczy mark in the bottom-right corner of exercise footage. A soft dark
 * pill keeps it readable on both the white studio videos and the dark loops. */
export function Watermark({ className = "" }: { className?: string }) {
  return (
    <div
      className={`absolute bottom-[3%] right-[2.5%] z-[1] pointer-events-none select-none flex items-center gap-1.5 rounded-full bg-[#1a1a2e]/45 backdrop-blur-[2px] pl-1.5 pr-2.5 py-1 opacity-80 ${className}`}
      aria-hidden
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo-white.png" alt="" className="h-[22px] w-[22px]" />
      <span className="font-brand text-[12.5px] font-semibold tracking-[-0.01em] text-white leading-none">Para Leczy</span>
    </div>
  )
}
