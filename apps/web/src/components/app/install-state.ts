"use client"

import { useSyncExternalStore } from "react"

/**
 * Jak na tym urządzeniu dodać stronę do ekranu głównego:
 *  installed — już działa jako aplikacja
 *  prompt    — przeglądarka ma własne okienko instalacji (Android, Chrome i Edge na komputerze)
 *  ios       — iPhone/iPad: tylko ręcznie, przez „Udostępnij”
 *  webview   — iPhone, podgląd strony w innej aplikacji (Messenger, Instagram): trzeba otworzyć Safari
 *  android / desktop — ręcznie, z menu przeglądarki
 */
export type InstallKind = "installed" | "prompt" | "ios" | "webview" | "android" | "desktop"

type InstallPromptEvent = Event & { prompt: () => Promise<unknown>; userChoice: Promise<{ outcome: string }> }

let promptEvent: InstallPromptEvent | null = null
let justInstalled = false
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

if (typeof window !== "undefined") {
  // Przeglądarka zgłasza to raz, wcześnie — dlatego nasłuch jest w module, nie w komponencie
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault()
    promptEvent = e as InstallPromptEvent
    emit()
  })
  window.addEventListener("appinstalled", () => {
    justInstalled = true
    promptEvent = null
    emit()
  })
}

export function isInstalledApp() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  )
}

function getKind(): InstallKind {
  if (justInstalled || isInstalledApp()) return "installed"
  if (promptEvent) return "prompt"
  const ua = navigator.userAgent
  // iPad przedstawia się jako Mac, ale ma ekran dotykowy
  if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) {
    return /Safari\//.test(ua) ? "ios" : "webview"
  }
  return /Android/.test(ua) ? "android" : "desktop"
}

function subscribe(cb: () => void) {
  listeners.add(cb)
  return () => {
    listeners.delete(cb)
  }
}

/** null = jeszcze nie wiadomo (serwer, pierwsze malowanie). */
export function useInstallKind(): InstallKind | null {
  return useSyncExternalStore(subscribe, getKind, () => null)
}

export async function askToInstall() {
  const e = promptEvent
  if (!e) return
  await e.prompt()
  await e.userChoice
  promptEvent = null // okienka można użyć tylko raz
  emit()
}

const DISMISS_KEY = "paraleczy:apka-ukryta"
const DISMISS_DAYS = 14

/** Zapisany jest moment zamknięcia — po dwóch tygodniach podpowiedź wraca (np. gdy ktoś usunął ikonę). */
function isDismissed() {
  try {
    const at = Number(localStorage.getItem(DISMISS_KEY))
    return Date.now() - at < DISMISS_DAYS * 86_400_000
  } catch {
    return false
  }
}

export function useInstallDismissed(): boolean {
  return useSyncExternalStore(
    subscribe,
    isDismissed,
    () => true,
  )
}

export function dismissInstall() {
  try {
    localStorage.setItem(DISMISS_KEY, String(Date.now()))
  } catch {
    // tryb prywatny — podpowiedź wróci przy następnej wizycie
  }
  emit()
}
