import { fmtDay, fmtNum, fmtPct, fmtSigned, VAS_MCID, type PainOutcome } from "@/lib/analytics/outcomes"
import { McidBadge, VerdictBadge } from "./OutcomeBadges"

function Tile({ label, value, sub, children }: { label: string; value: string; sub?: string; children?: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <p className="mb-1.5 text-sm font-medium text-gray-900">{label}</p>
      <p className="font-brand text-[28px] font-semibold leading-none tracking-[-0.02em] text-gray-900 tabular-nums">{value}</p>
      {sub && <p className="mt-1.5 text-xs leading-snug text-gray-600">{sub}</p>}
      {children && <div className="mt-2">{children}</div>}
    </div>
  )
}

function windowLabel(w: { from: string; to: string; days: number }) {
  const range = w.from === w.to ? fmtDay(w.from) : `${fmtDay(w.from)} – ${fmtDay(w.to)}`
  return `${range}, ${w.days} ${w.days === 1 ? "dzień" : "dni"}`
}

/** Kafelki: ból wyjściowy, obecny, zmiana, MCID. */
export function PainKpis({ pain }: { pain: PainOutcome }) {
  if (pain.status === "empty") return null
  const { baseline, current, change } = pain
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-6">
      <Tile label="Ból wyjściowy" value={baseline ? `${fmtNum(baseline.mean)}/10` : "—"} sub={baseline ? windowLabel(baseline) : undefined} />
      <Tile
        label="Ból obecny"
        value={current && pain.status !== "single" ? `${fmtNum(current.mean)}/10` : "—"}
        sub={current && pain.status !== "single" ? windowLabel(current) : "potrzebne ≥2 dni z oceną"}
      />
      <Tile
        label="Zmiana"
        value={change ? fmtSigned(change.points) : "—"}
        sub={change ? (change.pct !== null ? `${fmtPct(change.pct)} względem wyjściowego` : "ból wyjściowy = 0") : undefined}
      >
        <VerdictBadge verdict={pain.verdict} rising={change ? change.points > 0 : null} />
      </Tile>
      <Tile
        label="Istotność kliniczna"
        value={pain.mcidReached === null ? "—" : pain.mcidReached ? "Tak" : "Nie"}
        sub={`próg: ≥${VAS_MCID.points} pkt lub ≥${VAS_MCID.pct}%`}
      >
        <McidBadge reached={pain.mcidReached} hasThreshold />
      </Tile>
    </div>
  )
}
