import { fmtDay, fmtNum, fmtPct, fmtSigned, VAS_MCID, type PainOutcome } from "@/lib/analytics/outcomes"
import { McidBadge, VerdictBadge } from "./OutcomeBadges"

function Tile({ label, value, sub, children }: { label: string; value: string; sub?: string; children?: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-gray-100 bg-gray-50/60 px-3 py-2.5 min-w-0">
      <p className="text-xs text-gray-500">{label}</p>
      <p className="mt-0.5 text-xl font-semibold text-gray-900 tabular-nums">{value}</p>
      {sub && <p className="text-[11px] text-gray-400 truncate" title={sub}>{sub}</p>}
      {children && <div className="mt-1">{children}</div>}
    </div>
  )
}

function windowLabel(w: { from: string; to: string; days: number }) {
  const range = w.from === w.to ? fmtDay(w.from) : `${fmtDay(w.from)} – ${fmtDay(w.to)}`
  return `${range} · ${w.days} ${w.days === 1 ? "dzień" : "dni"}`
}

/** Kafelki: ból wyjściowy, obecny, zmiana, MCID. */
export function PainKpis({ pain }: { pain: PainOutcome }) {
  if (pain.status === "empty") return null
  const { baseline, current, change } = pain
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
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
