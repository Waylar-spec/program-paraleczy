"use client"
/* eslint-disable @next/next/no-img-element -- exercise media comes from several CDNs (Supabase, Physitrack, YouTube, Vimeo); plain <img> keeps onError fallbacks simple */

import { useState } from "react"
import { Dumbbell, ListChecks, Lightbulb, Activity, Footprints } from "lucide-react"
import { useVimeoThumbnail } from "@/lib/hooks/useVimeoThumbnail"
import { specialKind, type ExerciseData } from "./model"

const isMp4 = (url: string) => /\.(mp4|webm)(\?|#|$)/i.test(url)

/** Still (or silent first frame) of an exercise, light placeholder otherwise.
 * Priority: Vimeo thumb > thumbnail > animated gif > mp4 loop > direct mp4.
 * Breathing gets the Para Leczy mark; cardio, advice and text-only exercises
 * without a picture get an icon tile. */
export function ExerciseThumb({
  ex,
  iconSize = 18,
  className = "w-full h-full object-cover",
  eager = false,
}: {
  ex: ExerciseData | null
  iconSize?: number
  className?: string
  /** Duże zdjęcie u góry ekranu: ładuj od razu. */
  eager?: boolean
}) {
  const [failed, setFailed] = useState<Set<string>>(new Set())
  const fail = (src: string) => setFailed((prev) => new Set([...prev, src]))
  const isVimeo = !!ex?.video_url && ex.video_url.includes("vimeo")
  const vimeoThumb = useVimeoThumbnail(isVimeo ? ex!.video_url : null)
  const kind = specialKind(ex)

  if (kind === "breathing" || (kind && !ex?.thumbnail_url && !ex?.animated_gif_url)) return <SpecialTile ex={ex} iconSize={iconSize} />

  const gif = ex?.animated_gif_url ?? null
  const directMp4 = ex?.video_url && !isVimeo && isMp4(ex.video_url) ? ex.video_url : null

  if (vimeoThumb) return <img src={vimeoThumb} alt="" className={className} />
  if (ex?.thumbnail_url && !failed.has(ex.thumbnail_url)) {
    return <img src={ex.thumbnail_url} alt="" loading={eager ? "eager" : "lazy"} fetchPriority={eager ? "high" : undefined} className={className} onError={() => fail(ex.thumbnail_url!)} />
  }
  if (gif && !isMp4(gif) && !failed.has(gif)) {
    return <img src={gif} alt="" loading="lazy" className={className} onError={() => fail(gif)} />
  }
  // "#t=0.1" makes iOS Safari paint the first frame without playing.
  const mp4 = gif && isMp4(gif) ? gif : directMp4
  if (mp4 && !failed.has(mp4)) {
    return <video src={`${mp4}#t=0.1`} className={className} muted playsInline preload="metadata" onError={() => fail(mp4)} />
  }

  const textOnly = !ex?.thumbnail_url && !ex?.video_url && !gif
  const Icon = textOnly ? ListChecks : Dumbbell
  return (
    <div className="w-full h-full flex items-center justify-center bg-gray-100">
      <Icon size={iconSize} className="text-gray-500" />
    </div>
  )
}

function SpecialTile({ ex, iconSize }: { ex: ExerciseData | null; iconSize: number }) {
  const kind = specialKind(ex)
  if (kind === "breathing") {
    return (
      <div className="flex h-full w-full items-center justify-center bg-navy-50">
        <img src="/logo.png" alt="" className="h-[68%] w-auto" />
      </div>
    )
  }
  const Icon = kind === "running" ? Footprints : kind === "advice" ? Lightbulb : Activity
  return (
    <div className="flex h-full w-full items-center justify-center bg-navy-50">
      <Icon size={iconSize} className="text-navy-600" />
    </div>
  )
}
