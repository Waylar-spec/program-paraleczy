/** Faint grid plus a warm glow from the top, so the letterboxing around the
 * footage reads as part of the app rather than a dead black screen. */
export function Backdrop({ grid = 0.045, glow = 0.1 }: { grid?: number; glow?: number }) {
  return (
    <>
      <div
        aria-hidden
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage: `linear-gradient(to right, rgba(255,255,255,${grid}) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,${grid}) 1px, transparent 1px)`,
          backgroundSize: "34px 34px",
        }}
      />
      <div
        aria-hidden
        className="absolute inset-0 pointer-events-none"
        style={{ background: `linear-gradient(to bottom, rgba(45,106,224,${glow}), transparent 55%)` }}
      />
    </>
  )
}
