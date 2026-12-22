"use client"

import Image from "next/image"
import Link from "next/link"
import { useParams, usePathname } from "next/navigation"

const PHONE = "665064377"

/**
 * Nawigacja pacjenta: same słowa, bez ikon. Na telefonie dolny pasek, od lg menu z boku.
 * Wysokość to 3.5rem + pasek „home” iPhone'a; czat i --nav w PatientShell liczą tak samo.
 */
export function PatientBottomNav() {
  const params = useParams()
  const pathname = usePathname()
  const base = `/p/${params?.kod as string}`

  const items: { href: string; label: string; short?: string; exact?: boolean }[] = [
    { href: base, label: "Start", exact: true },
    { href: `${base}/edukacja`, label: "Edukacja" },
    { href: `${base}/suplementy`, label: "Suplementy" },
    { href: `${base}/czat`, label: "Czat" },
    { href: `${base}/wizyta`, label: "Umów wizytę", short: "Wizyta" },
  ]
  const item = "flex flex-auto items-center justify-center px-1 text-[13px] transition-colors lg:flex-none lg:justify-start lg:rounded-full lg:px-4 lg:py-2.5 lg:text-[16px]"

  return (
    <nav
      aria-label="Nawigacja pacjenta"
      className="fixed inset-x-0 bottom-0 z-30 flex h-[calc(3.5rem+env(safe-area-inset-bottom))] border-t border-gray-200 bg-white px-1.5 pb-[env(safe-area-inset-bottom)] lg:right-auto lg:top-0 lg:h-screen lg:w-60 lg:flex-col lg:gap-1 lg:border-r lg:border-t-0 lg:px-4 lg:py-8"
    >
      <Link href={base} prefetch={false} className="mb-8 hidden items-center gap-2.5 px-4 lg:flex">
        <Image src="/logo.png" alt="" width={32} height={32} />
        <span className="font-brand text-[20px] font-semibold tracking-[-0.02em] text-gray-900">Para Leczy</span>
      </Link>
      {items.map(({ href, label, short, exact }) => {
        const active = exact ? pathname === href : pathname.startsWith(href)
        return (
          <Link
            key={href}
            href={href}
            prefetch={false}
            aria-current={active ? "page" : undefined}
            className={`${item} ${active ? "font-semibold text-navy-600 lg:bg-navy-50" : "font-medium text-gray-700 hover:text-gray-900 lg:hover:bg-gray-50"}`}
          >
            {short ? <><span className="lg:hidden">{short}</span><span className="hidden lg:inline">{label}</span></> : label}
          </Link>
        )
      })}
      <a href={`tel:${PHONE}`} className={`${item} font-medium text-gray-700 hover:text-gray-900 lg:mt-auto lg:hover:bg-gray-50`}>
        Zadzwoń
      </a>
    </nav>
  )
}
