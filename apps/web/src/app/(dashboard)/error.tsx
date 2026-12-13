"use client"

import { RouteError } from "@/components/layout/RouteError"

export default function DashboardError({ error, retry }: { error: unknown; retry: () => void }) {
  return <RouteError error={error} retry={retry} backHref="/pacjenci" backLabel="Lista pacjentów" />
}
