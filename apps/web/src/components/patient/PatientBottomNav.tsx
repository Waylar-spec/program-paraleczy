"use client"

import { BookOpen, House, MessageCircle, CalendarDays, Phone, Pill } from "lucide-react"
import { useParams, usePathname } from "next/navigation"
import Link from "next/link"

const PHONE = "665064377"
const ACCENT = "#2d6ae0"

/**
 * Ciemny pasek jak w Fizjofy (ekran startowy i program są ciemne).
 * Wysokość zostaje h-14 — czat liczy na nią w calc(100vh - 3.5rem).
 */
export function PatientBottomNav() {
  const params = useParams()
  const pathname = usePathname()
  const kod = params?.kod as string

  const items = [
    { href: `/p/${kod}`, icon: House, label: "Start", exact: true },
    { href: `/p/${kod}/edukacja`, icon: BookOpen, label: "Edukacja", exact: false },
    { href: `/p/${kod}/suplementy`, icon: Pill, label: "Suplementy", exact: false },
    { href: `/p/${kod}/czat`, icon: MessageCircle, label: "Czat", exact: false },
    { href: `/p/${kod}/wizyta`, icon: CalendarDays, label: "Umów wizytę", short: "Wizyta", exact: false, highlight: true },
  ]

  return (
    <nav
      aria-label="Nawigacja pacjenta"
      className="fixed bottom-0 left-0 right-0 z-30 flex h-14 border-t border-white/[0.08] bg-[#0d0f1a]/95 backdrop-blur-md lg:top-0 lg:right-auto lg:h-screen lg:w-60 lg:flex-col lg:gap-1 lg:border-r lg:border-t-0 lg:px-3 lg:py-6"
    >
      <div className="mb-6 hidden px-3 lg:block">
        <p className="text-[17px] font-semibold tracking-[-0.02em] text-white">
          Para <span style={{ color: ACCENT }}>Leczy</span>
        </p>
        <p className="mt-0.5 text-[12px] text-[#8a8a8a]">Twoja rehabilitacja</p>
      </div>
      {items.map(({ href, icon: Icon, label, short, exact, highlight }) => {
        const isActive = exact ? pathname === href : pathname.startsWith(href)
        return (
          <Link
            key={href}
            href={href}
            prefetch={false}
            aria-current={isActive ? "page" : undefined}
            className={`flex flex-1 flex-col items-center justify-center gap-0.5 transition-colors hover:bg-white/[0.04] lg:flex-none lg:flex-row lg:justify-start lg:gap-3 lg:rounded-xl lg:px-3 lg:py-2.5 ${
              isActive ? "lg:bg-white/[0.06]" : highlight ? "text-white" : "text-[#8a8a8a]"
            }`}
            style={isActive ? { color: ACCENT } : undefined}
          >
            <Icon size={20} strokeWidth={isActive ? 2.4 : 2} />
            {/* Sześć pozycji na wąskim telefonie: krótsza etykieta, pełna w menu bocznym */}
            <span className={`text-[10.5px] lg:text-[14px] ${isActive || highlight ? "font-semibold" : "font-medium"}`}>
              {short ? <><span className="lg:hidden">{short}</span><span className="hidden lg:inline">{label}</span></> : label}
            </span>
          </Link>
        )
      })}
      <a
        href={`tel:${PHONE}`}
        className="flex flex-1 flex-col items-center justify-center gap-0.5 text-[#8a8a8a] transition-colors hover:bg-white/[0.04] lg:mt-auto lg:flex-none lg:flex-row lg:justify-start lg:gap-3 lg:rounded-xl lg:px-3 lg:py-2.5"
      >
        <Phone size={20} />
        <span className="text-[10.5px] font-medium lg:text-[14px]">Zadzwoń</span>
      </a>
    </nav>
  )
}
