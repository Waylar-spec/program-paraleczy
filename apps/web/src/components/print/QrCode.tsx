import { encode } from "uqr"

/** Kod QR jako SVG: ostry na każdej drukarce, bez zapytań do obcych serwisów. */
export function QrCode({ value, className }: { value: string; className?: string }) {
  const { data, size } = encode(value, { ecc: "M", border: 0 })
  const d = data.flatMap((row, y) => row.flatMap((on, x) => (on ? [`M${x} ${y}h1v1h-1z`] : []))).join("")
  return (
    <svg viewBox={`0 0 ${size} ${size}`} className={className} shapeRendering="crispEdges" role="img" aria-label="Kod QR">
      <path d={d} fill="#1A1A2E" />
    </svg>
  )
}
