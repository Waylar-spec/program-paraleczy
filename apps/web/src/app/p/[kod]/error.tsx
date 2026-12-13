"use client"

import { RouteError } from "@/components/layout/RouteError"

export default function PatientPortalError({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <div className="max-w-2xl mx-auto px-4 py-6">
      <RouteError error={error} retry={retry} />
    </div>
  )
}
