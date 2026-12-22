"use client"

/* eslint-disable @next/next/no-img-element -- mała statyczna ikona */
import { useState, type ReactNode } from "react"
import { Share, X } from "lucide-react"
import { askToInstall, dismissInstall, useInstallDismissed, useInstallKind, type InstallKind } from "./install-state"

const STEPS: Record<Exclude<InstallKind, "installed" | "prompt">, ReactNode[]> = {
  ios: [
    <>
      Stuknij <Share size={17} aria-hidden className="mx-0.5 inline-block align-[-3px] text-navy-500" /> <b>Udostępnij</b>. Jeśli go nie widać, najpierw stuknij <b>…</b> obok adresu strony.
    </>,
    <>Przewiń listę i wybierz <b>Do ekranu początkowego</b>.</>,
    <>Stuknij <b>Dodaj</b>.</>,
  ],
  webview: [
    <>Otwórz tę stronę w <b>Safari</b>. W menu tej aplikacji szukaj „Otwórz w przeglądarce”.</>,
    <>W Safari stuknij <Share size={17} aria-hidden className="mx-0.5 inline-block align-[-3px] text-navy-500" /> <b>Udostępnij</b>.</>,
    <>Wybierz <b>Do ekranu początkowego</b> i stuknij <b>Dodaj</b>.</>,
  ],
  android: [
    <>Otwórz menu przeglądarki <b>⋮</b> w rogu ekranu.</>,
    <>Wybierz <b>Dodaj do ekranu głównego</b> albo <b>Zainstaluj aplikację</b>.</>,
  ],
  desktop: [
    <>W Safari na Macu: menu <b>Plik</b>, potem <b>Dodaj do Docka</b>.</>,
    <>W Chrome i Edge: ikona instalacji po prawej stronie paska adresu.</>,
  ],
}

/**
 * Podpowiedź „dodaj do ekranu głównego”. Domyślnie tylko na telefonie a po zamknięciu wraca za dwa tygodnie;
 * `always` (Ustawienia) pokazuje ją też na komputerze i po dodaniu.
 */
export function InstallApp({ app, always = false, className = "" }: { app: "pacjent" | "panel"; always?: boolean; className?: string }) {
  const kind = useInstallKind()
  const dismissed = useInstallDismissed()
  const [open, setOpen] = useState(false)

  if (kind === null) return null
  if (!always && (dismissed || kind === "installed")) return null

  const steps = kind === "installed" || kind === "prompt" ? null : STEPS[kind]

  return (
    <section aria-label="Aplikacja na ekranie głównym" className={`rounded-[24px] bg-white p-5 ${always ? "" : "lg:hidden"} ${className}`}>
      <div className="flex items-start gap-4">
        <img src={`/app/${app}-192.png`} alt="" width={52} height={52} className="shrink-0 rounded-[13px] ring-1 ring-gray-200" />
        <div className="min-w-0 flex-1">
          <h2 className="text-[18px] font-semibold leading-[1.25] text-gray-900">
            {kind === "installed" ? "Masz już aplikację" : "Otwieraj jako aplikację"}
          </h2>
          <p className="mt-1 text-[15px] leading-[21px] text-gray-600">
            {kind === "installed"
              ? "Para Leczy jest dodane na tym urządzeniu."
              : app === "pacjent"
                ? "Dodaj ikonę na ekran telefonu. Ćwiczenia otworzysz jednym stuknięciem, bez kodu."
                : "Dodaj panel na ekran telefonu albo do Docka. Otworzy się bez paska przeglądarki."}
          </p>
        </div>
        {!always && (
          <button type="button" onClick={dismissInstall} aria-label="Nie teraz" className="-mr-2 -mt-2 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-gray-500 hover:bg-gray-100">
            <X size={18} />
          </button>
        )}
      </div>

      {open && steps && (
        <ol className="mt-4 space-y-3">
          {steps.map((step, i) => (
            <li key={i} className="flex gap-3 text-[16px] leading-[23px] text-gray-900">
              {kind !== "desktop" && (
                <span aria-hidden className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-navy-50 text-[14px] font-semibold text-navy-600">{i + 1}</span>
              )}
              <span className="min-w-0">{step}</span>
            </li>
          ))}
        </ol>
      )}

      {kind !== "installed" && !open && (
        <button
          type="button"
          onClick={() => (kind === "prompt" ? askToInstall() : setOpen(true))}
          className="mt-4 h-12 w-full rounded-full bg-navy-50 text-[16px] font-semibold text-navy-600 transition-colors hover:bg-navy-100 sm:w-auto sm:px-7"
        >
          {kind === "prompt" ? "Dodaj aplikację" : "Pokaż, jak dodać"}
        </button>
      )}
    </section>
  )
}
