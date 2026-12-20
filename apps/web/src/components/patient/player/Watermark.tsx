/** Para Leczy mark in the bottom-right corner of exercise footage. A soft dark
 * pill keeps it readable on both the white studio videos and the dark loops. */
export function Watermark({ className = "" }: { className?: string }) {
  return (
    <div
      className={`absolute bottom-[3%] right-[2.5%] z-[1] pointer-events-none select-none flex items-center gap-1.5 rounded-full bg-black/30 backdrop-blur-[2px] pl-1.5 pr-2.5 py-1 opacity-75 ${className}`}
      aria-hidden
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo-mark.png" alt="" className="h-[22px] w-auto invert" />
      <span className="text-[12.5px] font-semibold tracking-[-0.01em] text-white leading-none">
        Para <span className="text-[#ff5a64]">Leczy</span>
      </span>
    </div>
  )
}
