"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { Dumbbell } from "lucide-react"
import { Watermark } from "./Watermark"

export type MediaSource = {
  name: string
  thumbnail_url: string | null
  animated_gif_url?: string | null
  video_url: string | null
}

function embedUrl(url: string): string | null {
  const yt = url.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/)
  if (yt) return `https://www.youtube.com/embed/${yt[1]}?autoplay=1&mute=1&loop=1&playlist=${yt[1]}&controls=0&playsinline=1&rel=0&modestbranding=1`
  const vi = url.match(/vimeo\.com\/(?:video\/)?(\d+)/)
  if (vi) return `https://player.vimeo.com/video/${vi[1]}?background=1&dnt=1`
  return null
}

export const isVideoFile = (u: string) => /\.(mp4|webm|mov)(\?|$)/i.test(u)

/** A still for the exercise cards: the thumbnail, else an image loop. */
export function stillOf(ex: MediaSource | null): string | null {
  if (!ex) return null
  if (ex.thumbnail_url) return ex.thumbnail_url
  if (ex.animated_gif_url && !isVideoFile(ex.animated_gif_url)) return ex.animated_gif_url
  return null
}

/** Short loop first (it reads better on repeat than a full demo video), then
 * the full video, then a still. Always muted: the voice is the cue.
 *
 * The footage sits in a band shaped to its own aspect ratio, centred in the
 * free space — never cropped, never blown up past what fits. */
export function LoopMedia({ ex, playing, mark = true }: { ex: MediaSource | null; playing: boolean; mark?: boolean }) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [failed, setFailed] = useState<string[]>([])
  const [aspect, setAspect] = useState<number | null>(null)

  const candidates = useMemo(() => {
    const list: { type: "video" | "img" | "embed"; src: string }[] = []
    if (!ex) return list
    const gif = ex.animated_gif_url
    if (gif) list.push({ type: isVideoFile(gif) ? "video" : "img", src: gif })
    if (ex.video_url) {
      const emb = embedUrl(ex.video_url)
      if (emb) list.push({ type: "embed", src: emb })
      else if (isVideoFile(ex.video_url)) list.push({ type: "video", src: ex.video_url })
    }
    if (ex.thumbnail_url) list.push({ type: "img", src: ex.thumbnail_url })
    return list
  }, [ex])
  const media = candidates.find((c) => !failed.includes(c.src))

  useEffect(() => {
    const v = videoRef.current
    if (!v) return
    v.muted = true
    if (playing) v.play().catch(() => {})
    else v.pause()
  }, [playing, media?.src])

  const onError = () => {
    if (!media) return
    setAspect(null)
    setFailed((f) => [...f, media.src])
  }

  if (!media) {
    return (
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="w-24 h-24 rounded-full bg-white/[0.04] border border-white/[0.06] flex items-center justify-center">
          <Dumbbell size={34} className="text-white/25" />
        </div>
      </div>
    )
  }

  const ar = media.type === "embed" ? 16 / 9 : aspect ?? 16 / 9

  return (
    <div className="absolute inset-0 flex items-center justify-center [container-type:size]">
      <div
        className="relative bg-black overflow-hidden"
        style={{ width: `min(100cqw, calc(100cqh * ${ar}))`, aspectRatio: String(ar) }}
      >
        {media.type === "embed" ? (
          <iframe src={media.src} title={ex?.name ?? "Ćwiczenie"} className="absolute inset-0 w-full h-full pointer-events-none" allow="autoplay; encrypted-media" />
        ) : media.type === "video" ? (
          <video
            ref={videoRef}
            key={media.src}
            src={media.src}
            className="absolute inset-0 w-full h-full object-contain"
            muted loop playsInline autoPlay preload="auto"
            onLoadedMetadata={(e) => {
              const v = e.currentTarget
              if (v.videoWidth && v.videoHeight) setAspect(v.videoWidth / v.videoHeight)
            }}
            onError={onError}
          />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={media.src}
            src={media.src}
            alt={ex?.name ?? ""}
            className="absolute inset-0 w-full h-full object-contain"
            onLoad={(e) => {
              const i = e.currentTarget
              if (i.naturalWidth && i.naturalHeight) setAspect(i.naturalWidth / i.naturalHeight)
            }}
            onError={onError}
          />
        )}
        {mark && <Watermark />}
      </div>
    </div>
  )
}
