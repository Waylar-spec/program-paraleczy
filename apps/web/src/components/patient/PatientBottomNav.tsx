"use client"

import Image from "next/image"
import Link from "next/link"
import { useParams, usePathname } from "next/navigation"
import { GLASS_ITEM, GlassNav } from "@/components/layout/GlassNav"

const PHONE = "665064377"

/** Nawigacja pacjenta: same słowa, bez ikon. Na telefonie szklany pasek na dole, od lg menu z boku. */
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
  const item = "rounded-full px-4 py-2.5 text-[16px] transition-colors"

  return (
    <>
      <GlassNav label="Nawigacja pacjenta" className="z-30 lg:hidden" items={items.map((i) => ({ ...i, label: i.short ?? i.label }))}>
        <a href={`tel:${PHONE}`} className={`${GLASS_ITEM} font-medium text-gray-900`}>Zadzwoń</a>
      </GlassNav>

      <nav aria-label="Nawigacja pacjenta" className="fixed left-0 top-0 z-30 hidden h-screen w-60 flex-col gap-1 border-r border-gray-200 bg-white px-4 py-8 lg:flex">
        <Link href={base} prefetch={false} className="mb-8 flex items-center gap-2.5 px-4">
          <Image src="/logo.png" alt="" width={32} height={32} />
          <span className="font-brand text-[20px] font-semibold tracking-[-0.02em] text-gray-900">Para Leczy</span>
        </Link>
        {items.map(({ href, label, exact }) => {
          const active = exact ? pathname === href : pathname.startsWith(href)
          return (
            <Link
              key={href}
              href={href}
              prefetch={false}
              aria-current={active ? "page" : undefined}
              className={`${item} ${active ? "bg-navy-50 font-semibold text-navy-600" : "font-medium text-gray-700 hover:bg-gray-50 hover:text-gray-900"}`}
            >
              {label}
            </Link>
          )
        })}
        <a href={`tel:${PHONE}`} className={`${item} mt-auto font-medium text-gray-700 hover:bg-gray-50 hover:text-gray-900`}>
          Zadzwoń
        </a>
      </nav>
    </>
  )
}
