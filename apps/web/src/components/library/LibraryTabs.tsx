"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

const TABS = [
  { label: "Ćwiczenia", href: "/biblioteka" },
  { label: "Szablony", href: "/biblioteka/szablony" },
  { label: "Protokoły", href: "/biblioteka/protokoly" },
  { label: "Edukacja", href: "/biblioteka/edukacja" },
  { label: "Kwestionariusze", href: "/biblioteka/kwestionariusze" },
  { label: "Suplementy", href: "/biblioteka/suplementy" },
]

export function LibraryTabs() {
  const pathname = usePathname()

  return (
    <div className="border-b border-gray-200">
      <nav className="flex gap-5 sm:gap-6 overflow-x-auto -mx-4 px-4 md:mx-0 md:px-0 [scrollbar-width:none]">
        {TABS.map((tab) => {
          const isActive = pathname === tab.href
          return (
            <Link
              key={tab.href}
              href={tab.href}
              prefetch={false}
              className={`pb-3 text-[16px] font-medium border-b-2 transition-colors whitespace-nowrap ${
                isActive
                  ? "border-navy-500 text-navy-600"
                  : "border-transparent text-gray-600 hover:text-gray-900"
              }`}
            >
              {tab.label}
            </Link>
          )
        })}
      </nav>
    </div>
  )
}
