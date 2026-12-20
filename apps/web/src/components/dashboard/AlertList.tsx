import Link from "next/link"
import {
  AlertTriangle,
  ChevronRight,
  ClipboardList,
  CalendarClock,
  CalendarX,
  Flame,
  MessageCircle,
  MoonStar,
  SmartphoneNfc,
  TrendingDown,
  UserX,
  CheckCircle2, MessageSquareWarning, ArrowUpRight } from "lucide-react"
import {
  ALERT_TYPE_LABEL,
  SEVERITY_LABEL,
  type AlertSeverity,
  type AlertType,
  type PatientAlert,
} from "@/lib/analytics/alerts"
import { cn } from "@/lib/utils"

const TYPE_ICON: Record<AlertType, typeof Flame> = {
  pain_spike: Flame,
  unread_messages: MessageCircle,
  never_logged_in: SmartphoneNfc,
  never_exercised: UserX,
  inactive: MoonStar,
  survey_overdue: ClipboardList,
  low_adherence: TrendingDown,
  program_ending: CalendarClock,
  program_ended: CalendarX,
  patient_feedback: MessageSquareWarning,
  phase_ready: ArrowUpRight,
}

const SEVERITY_STYLE: Record<AlertSeverity, { dot: string; icon: string; badge: string }> = {
  high: { dot: "bg-red-500", icon: "bg-red-50 text-red-600", badge: "bg-red-50 text-red-700" },
  medium: { dot: "bg-amber-500", icon: "bg-amber-50 text-amber-700", badge: "bg-amber-50 text-amber-800" },
  low: { dot: "bg-gray-300", icon: "bg-gray-100 text-gray-500", badge: "bg-gray-100 text-gray-600" },
}

function AlertRow({ alert }: { alert: PatientAlert }) {
  const Icon = TYPE_ICON[alert.type]
  const style = SEVERITY_STYLE[alert.severity]
  return (
    <li className="flex items-center gap-3 px-4 py-3 hover:bg-gray-50/70 transition-colors">
      <div className={cn("w-9 h-9 rounded-full flex items-center justify-center shrink-0", style.icon)}>
        <Icon size={16} aria-hidden />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 min-w-0">
          <Link
            href={alert.href}
            prefetch={false}
            className="font-medium text-gray-900 hover:text-navy-600 truncate"
          >
            {alert.patientName}
          </Link>
          <span className={cn("text-[11px] px-1.5 py-0.5 rounded font-medium shrink-0", style.badge)}>
            {ALERT_TYPE_LABEL[alert.type]}
          </span>
        </div>
        <p className="text-sm text-gray-700 truncate">{alert.reason}</p>
        {alert.detail && <p className="text-xs text-gray-400 truncate">{alert.detail}</p>}
      </div>
      <div className="flex items-center gap-1 shrink-0">
        <Link
          href={alert.chatHref}
          prefetch={false}
          title="Otwórz czat"
          aria-label={`Otwórz czat z: ${alert.patientName}`}
          className={cn(
            "inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border text-sm transition-colors",
            alert.type === "unread_messages"
              ? "border-navy-500 bg-navy-500 text-white hover:bg-navy-600"
              : "border-gray-200 text-gray-600 hover:bg-gray-50 hover:text-navy-600"
          )}
        >
          <MessageCircle size={14} aria-hidden />
          <span className="hidden md:inline">{alert.type === "unread_messages" ? "Odpowiedz" : "Czat"}</span>
        </Link>
        <Link
          href={alert.href}
          prefetch={false}
          title="Otwórz profil pacjenta"
          aria-label={`Otwórz profil: ${alert.patientName}`}
          className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg border border-gray-200 text-sm text-gray-600 hover:bg-gray-50 hover:text-navy-600 transition-colors"
        >
          <span className="hidden md:inline">Profil</span>
          <ChevronRight size={14} aria-hidden />
        </Link>
      </div>
    </li>
  )
}

function Group({ severity, alerts, collapsed }: { severity: AlertSeverity; alerts: PatientAlert[]; collapsed?: boolean }) {
  if (!alerts.length) return null
  const patients = new Set(alerts.map((a) => a.patientId)).size
  const header = (
    <div className="flex items-center gap-2 px-4 py-2.5 bg-gray-50/80 border-b border-gray-100 text-sm">
      <span className={cn("w-2 h-2 rounded-full", SEVERITY_STYLE[severity].dot)} aria-hidden />
      <span className="font-medium text-gray-800">{SEVERITY_LABEL[severity]}</span>
      <span className="text-gray-400">
        {alerts.length} · {patients} {patients === 1 ? "pacjent" : "pacjentów"}
      </span>
      {collapsed && <ChevronRight size={14} className="ml-auto text-gray-400 transition-transform group-open:rotate-90" aria-hidden />}
    </div>
  )
  const list = (
    <ul className="divide-y divide-gray-100">
      {alerts.map((a) => (
        <AlertRow key={a.id} alert={a} />
      ))}
    </ul>
  )
  if (collapsed) {
    return (
      <details className="group border-t border-gray-100 first:border-t-0">
        <summary className="cursor-pointer list-none [&::-webkit-details-marker]:hidden">{header}</summary>
        {list}
      </details>
    )
  }
  return (
    <section className="border-t border-gray-100 first:border-t-0">
      {header}
      {list}
    </section>
  )
}

export function AlertList({ alerts }: { alerts: PatientAlert[] }) {
  const by = (s: AlertSeverity) => alerts.filter((a) => a.severity === s)
  const high = by("high")
  const medium = by("medium")
  const low = by("low")

  return (
    <div id="alerty" className="bg-white rounded-xl border border-gray-200 overflow-hidden scroll-mt-20">
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
        <h2 className="font-semibold text-gray-900 flex items-center gap-2">
          <AlertTriangle size={16} className="text-amber-600" aria-hidden />
          Kto potrzebuje uwagi
        </h2>
        <span className="text-xs text-gray-400">{alerts.length} alertów</span>
      </div>
      {alerts.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-14 text-center">
          <CheckCircle2 size={28} className="text-emerald-500 mb-2" aria-hidden />
          <p className="text-sm font-medium text-gray-800">Wszystko w porządku</p>
          <p className="text-xs text-gray-400 mt-1">Żaden pacjent nie wymaga dziś uwagi.</p>
        </div>
      ) : (
        <>
          <Group severity="high" alerts={high} />
          <Group severity="medium" alerts={medium} />
          <Group severity="low" alerts={low} collapsed={high.length + medium.length > 0} />
        </>
      )}
    </div>
  )
}
