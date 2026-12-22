import { cache } from "react"
import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { SharedSetView } from "@/components/shared/SharedSetView"
import { getPhaseForTemplate } from "@/lib/print/phase"
import { getSharedSet } from "@/lib/shared-set"

const load = cache(getSharedSet)

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const set = await load((await params).id)
  return { title: set ? `${set.name} — Para Leczy` : "Para Leczy", robots: { index: false, follow: false } }
}

/** Tu prowadzi kod QR z wydruku szablonu. */
export default async function ZestawPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const [set, phase] = await Promise.all([load(id), getPhaseForTemplate(id)])
  if (!set) notFound()
  return (
    <SharedSetView
      set={set}
      phase={phase ? { ...phase, duration_weeks: phase.duration_weeks ?? 0 } : null}
    />
  )
}
