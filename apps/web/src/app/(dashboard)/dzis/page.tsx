import { redirect } from "next/navigation"
import { getDashboardData } from "@/lib/analytics/dashboard"
import { loadExtraAlerts } from "@/lib/analytics/extra-alerts"
import { loadTodo } from "@/lib/analytics/todo"
import { TodoPanel } from "@/components/dashboard/TodoPanel"
import { getAuthUser } from "@/lib/supabase/server"
import { InstallApp } from "@/components/app/InstallApp"
import { KpiRow } from "@/components/dashboard/KpiRow"
import { AlertList } from "@/components/dashboard/AlertList"
import { ActivityFeed } from "@/components/dashboard/ActivityFeed"
import { EndingPrograms } from "@/components/dashboard/EndingPrograms"

export const metadata = { title: "Dziś — Para Leczy" }

export default async function DzisPage() {
  const now = new Date()
  const user = await getAuthUser()
  if (!user) redirect("/login")
  const [data, extra, todo] = await Promise.all([getDashboardData(now), loadExtraAlerts(user.id), loadTodo(user.id)])
  if (!data) redirect("/login")
  const order = { high: 0, medium: 1, low: 2 } as const
  const alerts = [...data.alerts, ...extra.filter((a) => a.type !== "phase_ready")].sort((a, b) => order[a.severity] - order[b.severity])

  const dateLabel = now.toLocaleDateString("pl-PL", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: data.config.timeZone,
  })

  return (
    <div className="space-y-9">
      <div>
        <h1 className="text-[40px] font-semibold leading-[1.05] text-gray-900">Dziś</h1>
        <p className="mt-1.5 text-[16px] text-gray-600 first-letter:uppercase">{dateLabel}</p>
      </div>

      <InstallApp app="panel" />

      <KpiRow kpis={data.kpis} sessionsPerWeek={data.config.expectedSessionsPerWeek} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <div className="lg:col-span-2 space-y-6 min-w-0">
          <TodoPanel phases={todo.phases} stale={todo.stale} expired={todo.expired} easier={todo.easier} />
          <AlertList alerts={alerts} />
        </div>
        <div className="space-y-6">
          <EndingPrograms programs={data.endingSoon} days={data.config.endingSoonDays} />
          <ActivityFeed items={data.activity} now={now} />
        </div>
      </div>
    </div>
  )
}
