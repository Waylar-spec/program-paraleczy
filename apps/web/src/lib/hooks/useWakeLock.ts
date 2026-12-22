"use client"

import { useEffect } from "react"

/** Keep the phone's screen on while training. Released automatically when
 * the tab is hidden, so it's re-requested on return. */
export function useWakeLock(active: boolean) {
  useEffect(() => {
    if (!active || typeof navigator === "undefined" || !("wakeLock" in navigator)) return
    type Lock = { release: () => Promise<void> }
    const wl = (navigator as Navigator & { wakeLock: { request: (t: "screen") => Promise<Lock> } }).wakeLock
    let lock: Lock | null = null
    const request = async () => {
      try { lock = await wl.request("screen") } catch { /* not allowed — fine */ }
    }
    const onVisible = () => { if (document.visibilityState === "visible") request() }
    request()
    document.addEventListener("visibilitychange", onVisible)
    return () => {
      document.removeEventListener("visibilitychange", onVisible)
      lock?.release().catch(() => {})
    }
  }, [active])
}
