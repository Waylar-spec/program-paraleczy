"use client"

import { useEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { Download, X } from "lucide-react"

/** Link, który od razu zapisuje plik (Supabase Storage dodaje nagłówek pobierania przy ?download). */
function downloadUrl(url: string, name: string) {
  const u = new URL(url)
  u.searchParams.set("download", `${name}.pdf`)
  return u.toString()
}

/**
 * Przewodnik PDF w oknie na cały ekran. Strony rysujemy sami (pdf.js), bo iPhone
 * w ramce pokazuje tylko pierwszą. „Wstecz” w telefonie zamyka okno, a nie aplikację.
 */
export function PdfViewer({ name, url, onClose }: { name: string; url: string; onClose: () => void }) {
  const pages = useRef<HTMLDivElement>(null)
  const closeButton = useRef<HTMLButtonElement>(null)
  const onCloseRef = useRef(onClose)
  const [state, setState] = useState<"loading" | "ready" | "error">("loading")

  useEffect(() => { onCloseRef.current = onClose })

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null
    closeButton.current?.focus()
    const overflow = document.body.style.overflow
    document.body.style.overflow = "hidden"

    if (!window.history.state?.pdf) window.history.pushState({ ...window.history.state, pdf: true }, "")
    const onPop = () => onCloseRef.current()
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") window.history.back() }
    window.addEventListener("popstate", onPop)
    window.addEventListener("keydown", onKey)
    return () => {
      window.removeEventListener("popstate", onPop)
      window.removeEventListener("keydown", onKey)
      document.body.style.overflow = overflow
      opener?.focus()
    }
  }, [])

  useEffect(() => {
    const host = pages.current
    if (!host) return
    let cancelled = false
    let destroy: (() => void) | undefined

    async function draw(host: HTMLDivElement) {
      // Wersja „legacy” działa też na starszych iPhone'ach; ładuje się dopiero po otwarciu przewodnika.
      const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs")
      pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/legacy/build/pdf.worker.min.mjs", import.meta.url).toString()
      if (cancelled) return
      const task = pdfjs.getDocument({ url })
      destroy = () => void task.destroy()
      const doc = await task.promise
      host.replaceChildren()
      // Poradnik na telefon ma wąskie strony: na komputerze nie rozciągamy ich do szerokości A4.
      const narrow = (await doc.getPage(1)).getViewport({ scale: 1 }).width < 400
      if (cancelled) return
      host.style.maxWidth = narrow ? "480px" : ""
      // Zapas rozdzielczości, żeby tekst był ostry po powiększeniu palcami.
      const width = Math.min(1600, host.clientWidth * Math.max(2, window.devicePixelRatio || 1))
      for (let n = 1; n <= doc.numPages; n++) {
        const page = await doc.getPage(n)
        if (cancelled) return
        const viewport = page.getViewport({ scale: width / page.getViewport({ scale: 1 }).width })
        const canvas = document.createElement("canvas")
        canvas.width = Math.floor(viewport.width)
        canvas.height = Math.floor(viewport.height)
        canvas.className = "block h-auto w-full bg-white shadow-[0_0_0_1px_#E1E2E8]"
        canvas.setAttribute("role", "img")
        canvas.setAttribute("aria-label", `Strona ${n} z ${doc.numPages}`)
        host.append(canvas)
        await page.render({ canvas, viewport }).promise
        if (cancelled) return
        if (n === 1) setState("ready")
      }
    }

    draw(host).catch(() => { if (!cancelled) setState("error") })
    return () => {
      cancelled = true
      destroy?.()
    }
  }, [url])

  return createPortal(
    <div className="fixed inset-0 z-[80] flex flex-col bg-gray-50 text-gray-900" role="dialog" aria-modal="true" aria-label={name}>
      <div
        className="flex shrink-0 items-center gap-2 border-b border-gray-200 bg-white px-4 pb-3"
        style={{ paddingTop: "max(12px, env(safe-area-inset-top))" }}
      >
        <p className="line-clamp-2 min-w-0 flex-1 text-[16px] font-semibold leading-[20px]">{name}</p>
        <a
          href={downloadUrl(url, name)}
          className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full border border-gray-300 px-4 text-[15px] font-medium hover:bg-gray-50"
        >
          <Download size={18} aria-hidden />
          Pobierz
        </a>
        <button
          ref={closeButton}
          type="button"
          onClick={() => window.history.back()}
          aria-label="Zamknij"
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gray-100 outline-none hover:bg-gray-200 focus-visible:ring-2 focus-visible:ring-navy-500"
        >
          <X size={22} aria-hidden />
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-auto overscroll-contain" style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
        {state === "loading" && <p className="py-16 text-center text-[16px] text-gray-600">Otwieram przewodnik…</p>}
        {state === "error" && (
          <div className="px-6 py-16 text-center">
            <p className="text-[16px] text-gray-700">Nie udało się wyświetlić przewodnika. Sprawdź internet albo otwórz sam plik.</p>
            <a href={url} target="_blank" rel="noopener noreferrer" className="mt-5 inline-flex h-12 items-center rounded-full bg-navy-500 px-6 text-[16px] font-semibold text-white hover:bg-navy-600">
              Otwórz plik
            </a>
          </div>
        )}
        <div ref={pages} className={`mx-auto max-w-[860px] space-y-3 lg:py-6 ${state === "error" ? "hidden" : ""}`} />
      </div>
    </div>,
    document.body,
  )
}
