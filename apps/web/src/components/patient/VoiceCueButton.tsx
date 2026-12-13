"use client"

import { useEffect, useRef, useState } from "react"
import { Volume2, Pause } from "lucide-react"

/** Cues recorded for this app live in our own storage. The ones borrowed
 * from Fizjofy (cdn.fizjofy.pl) stay out of this view until each has been
 * checked against the video it would play over. */
export function hasOwnVoiceCue(url: string | null | undefined): url is string {
  return !!url && url.includes("/exercise-media/cues/")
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
      className="w-full h-11 rounded-xl bg-navy-50 text-navy-700 font-medium text-sm flex items-center justify-center gap-2 hover:bg-navy-100 transition-colors"
    >
      {playing ? <><Pause size={15} /> Zatrzymaj instrukcję</> : <><Volume2 size={15} /> Posłuchaj instrukcji</>}
    </button>
  )
}
