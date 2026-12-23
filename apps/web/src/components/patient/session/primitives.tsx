"use client"

// Wspólne klocki ekranów pacjenta: przycisk powrotu na zdjęciu, górny pasek,
// główny przycisk, przyklejony pasek akcji, tytuły sekcji i rozwijane bloki.

import { useEffect, useState } from "react"
import Link from "next/link"
import { ChevronDown, ChevronLeft, Printer, type LucideIcon } from "lucide-react"

const ROUND =
  "pointer-events-auto flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-gray-900 transition-colors hover:bg-gray-50"

/** Okrągły biały przycisk na zdjęciu (wróć, zamknij). */
export function RoundButton({
  icon: Icon,
  label,
  onClick,
  href,
}: {
  icon: LucideIcon
  label: string
  onClick?: () => void
  href?: string
}) {
  const inner = <Icon size={20} strokeWidth={2.2} />
  if (href) {
    return <Link href={href} prefetch={false} aria-label={label} className={ROUND}>{inner}</Link>
  }
  return <button type="button" onClick={onClick} aria-label={label} className={ROUND}>{inner}</button>
}

/** Ikonka drukarki przy programie: otwiera wersję na papier. `round` = sama ikonka na górnym pasku.
 * Zwykły <a>, nie <Link>: z ikony na ekranie głównym wydruk ma się otworzyć w oknie Safari. */
export function PrintLink({ kod, programId, round = false }: { kod: string; programId: string; round?: boolean }) {
  const href = `/drukuj/pacjent/${kod}/${programId}`
  if (round) {
    return (
      <a href={href} aria-label="Wydrukuj program" title="Wydrukuj program" className={ROUND}>
        <Printer size={20} strokeWidth={2.2} aria-hidden />
      </a>
    )
  }
  return (
    <a
      href={href}
      className="inline-flex shrink-0 h-10 items-center gap-2 rounded-full bg-navy-50 px-4 text-[15px] font-medium text-navy-600 transition-colors hover:bg-navy-100"
    >
      <Printer size={17} aria-hidden />
      Wydrukuj
    </a>
  )
}

/** True once the window has scrolled past `threshold` px. */
export function useScrolledPast(threshold: number) {
  const [past, setPast] = useState(false)
  useEffect(() => {
    const onScroll = () => setPast(window.scrollY > threshold)
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [threshold])
  return past
}

/** Górny pasek: nad zdjęciem sam przycisk powrotu, po przewinięciu biały pasek z tytułem. */
export function TopBar({
  title,
  solid,
  back,
  action,
}: {
  title: string
  solid: boolean
  /** Przycisk po prawej, np. drukarka. */
  action?: React.ReactNode
  back: { label: string; href?: string; onClick?: () => void }
}) {
  return (
    <div className={`fixed right-0 left-(--side,0px) top-0 z-20 pointer-events-none transition-colors duration-200 ${solid ? "border-b border-gray-200 bg-white" : "border-b border-transparent"}`}>
      <div className="mx-auto flex h-16 max-w-2xl items-center gap-2 px-3">
        <RoundButton icon={ChevronLeft} label={back.label} href={back.href} onClick={back.onClick} />
        <p
          aria-hidden
          className={`min-w-0 flex-1 truncate font-brand text-[17px] font-semibold text-gray-900 transition-opacity duration-200 ${solid ? "opacity-100" : "opacity-0"}`}
        >
          {title}
        </p>
        {action}
      </div>
    </div>
  )
}

/** Główny przycisk ekranu (niebieski) albo spokojny (obrys). */
export function PillButton({
  children,
  onClick,
  variant = "primary",
}: {
  children: React.ReactNode
  onClick?: () => void
  variant?: "primary" | "outline"
}) {
  const look =
    variant === "primary"
      ? "h-14 bg-navy-500 text-[17px] text-white hover:bg-navy-600"
      : "h-12 border border-gray-300 bg-white text-[16px] text-gray-900 hover:bg-gray-50"
  return (
    <button type="button" onClick={onClick} className={`flex w-full items-center justify-center gap-2 rounded-full px-6 font-semibold transition-colors ${look}`}>
      {children}
    </button>
  )
}

/** Przycisk przyklejony nad dolnym menu; lista znika pod nim, a tło sięga za menu do krawędzi ekranu. */
export function BottomActionBar({ children }: { children: React.ReactNode }) {
  return (
    <div className="pointer-events-none fixed right-0 left-(--side,0px) bottom-0 z-20">
      <div className="mx-auto max-w-2xl bg-gradient-to-b from-gray-50/0 to-gray-50 to-40% px-5 pb-[calc(max(var(--nav,0px),env(safe-area-inset-bottom))+0.75rem)] pt-9 lg:pb-6">
        <div className="pointer-events-auto flex flex-col gap-2.5">{children}</div>
      </div>
    </div>
  )
}

export function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="text-[22px] font-semibold text-gray-900">{children}</h2>
}

/** Rozwijany wiersz: tytuł i treść pod kreską. */
export function Collapsible({ title, defaultOpen = false, children }: { title: string; defaultOpen?: boolean; children: React.ReactNode }) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div>
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className="flex w-full items-center gap-3 py-4 text-left">
        <span className="min-w-0 flex-1 text-[16px] font-medium text-gray-900">{title}</span>
        <ChevronDown size={18} className={`shrink-0 text-gray-500 transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
      </button>
      {open ? <div className="pb-5">{children}</div> : null}
    </div>
  )
}

/** Zwykły tekst; zachowuje podział na linie wpisany przez terapeutę. */
export function Prose({ children }: { children: React.ReactNode }) {
  return <p className="whitespace-pre-line text-[16px] leading-[25px] text-gray-700">{children}</p>
}

/** Notatka terapeuty do ćwiczenia. */
export function TherapistNote({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-[20px] bg-navy-50 px-5 py-4">
      <p className="text-[16px] font-semibold text-gray-900">{title}</p>
      <p className="mt-1 whitespace-pre-line text-[16px] leading-[25px] text-gray-700">{children}</p>
    </div>
  )
}
