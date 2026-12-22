"use client"

import { useEffect, useRef, useState } from "react"
import { Volume2, Pause } from "lucide-react"

const FIZJOFY_CDN = "https://cdn.fizjofy.pl/"

/** True when the spoken instruction was recorded for the video the patient
 * sees: our own cues, or a Fizjofy cue playing over the Fizjofy loop of the
 * same exercise. A Fizjofy cue over a Physitrack video would describe a
 * different recording, so it stays silent. */
export function hasMatchingVoiceCue(ex: { audio_cue_url?: string | null; animated_gif_url?: string | null }): boolean {
  const cue = ex.audio_cue_url
  if (!cue) return false
  if (cue.includes("/exercise-media/cues/")) return true
  const slug = cue.startsWith(`${FIZJOFY_CDN}cues/`) ? cue.slice(`${FIZJOFY_CDN}cues/`.length).replace(/\.mp3$/, "") : null
  return !!slug && ex.animated_gif_url === `${FIZJOFY_CDN}loops/${slug}.mp4`
}

const PHYSITRACK_VIDEO = /^https:\/\/media\.physitrack\.com\/.+\.mp4(\?|$)/i

/** What the patient should hear for this exercise: our own cue when it matches
 * the footage; otherwise — until we record one — the Polish narration that
 * ships with the Physitrack video (played as audio, the footage stays muted). */
export function voiceUrlOf(ex: { audio_cue_url?: string | null; animated_gif_url?: string | null; video_url?: string | null }): string | null {
  if (hasMatchingVoiceCue(ex)) return ex.audio_cue_url!
  if (ex.animated_gif_url && PHYSITRACK_VIDEO.test(ex.animated_gif_url)) return ex.animated_gif_url
  if (ex.video_url && PHYSITRACK_VIDEO.test(ex.video_url)) return ex.video_url
  return null
}

/** Spoken instruction for the exercise. Tries to start on its own when the
 * exercise opens; where the browser blocks that (iPhone), the button does it. */
export function VoiceCueButton({ url }: { url: string }) {
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const [playing, setPlaying] = useState(false)

  useEffect(() => {
    const a = new Audio(url)
    audioRef.current = a
    const on = () => setPlaying(true)
    const off = () => setPlaying(false)
    a.addEventListener("play", on)
    a.addEventListener("pause", off)
    a.addEventListener("ended", off)
    a.play().catch(() => {})
    return () => {
      a.pause()
      a.removeEventListener("play", on)
      a.removeEventListener("pause", off)
      a.removeEventListener("ended", off)
    }
  }, [url])

  const toggle = () => {
    const a = audioRef.current
    if (!a) return
    if (a.paused) {
      if (a.ended) a.currentTime = 0
      a.play().catch(() => {})
    } else a.pause()
  }

  return (
    <button
      onClick={toggle}
      className="flex h-12 w-full items-center justify-center gap-2 rounded-full border border-gray-300 bg-white text-[16px] font-semibold text-gray-900 hover:bg-gray-50 transition-colors"
    >
      {playing ? <><Pause size={18} /> Zatrzymaj instrukcję</> : <><Volume2 size={18} /> Posłuchaj instrukcji</>}
    </button>
  )
}
