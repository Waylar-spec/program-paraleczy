import { redirect } from "next/navigation"
import { getDashboardData } from "@/lib/analytics/dashboard"
import { KpiRow } from "@/components/dashboard/KpiRow"
import { AlertList } from "@/components/dashboard/AlertList"
import { ActivityFeed } from "@/components/dashboard/ActivityFeed"
import { EndingPrograms } from "@/components/dashboard/EndingPrograms"

export const metadata = { title: "Dziś — Para Leczy" }

export default async function DzisPage() {
  const now = new Date()
  const data = await getDashboardData(now)
  if (!data) redirect("/login")

  const dateLabel = now.toLocaleDateString("pl-PL", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: data.config.timeZone,
  })

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Dziś</h1>
        <p className="text-sm text-gray-500 mt-1 first-letter:uppercase">{dateLabel}</p>
      </div>

      <KpiRow kpis={data.kpis} sessionsPerWeek={data.config.expectedSessionsPerWeek} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <div className="lg:col-span-2">
          <AlertList alerts={data.alerts} />
        </div>
        <div className="space-y-6">
          <EndingPrograms programs={data.endingSoon} days={data.config.endingSoonDays} />
          <ActivityFeed items={data.activity} now={now} />
        </div>
      </div>
    </div>
  )
}
