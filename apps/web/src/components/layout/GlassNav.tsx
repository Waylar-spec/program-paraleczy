"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"

export type GlassNavItem = { href: string; label: string; exact?: boolean }

/**
 * Dolne menu na telefonie: pływający pasek ze szkła (.pl-szklo w globals.css), wspólny dla pacjenta i panelu.
 * Podświetlenie przesuwa się od razu po stuknięciu, zanim wczyta się nowa strona.
 * Miejsce, które pasek zajmuje na dole, to --bar.
 */
export function GlassNav({ items, label, className = "", children }: {
  items: GlassNavItem[]
  label: string
  className?: string
  /** Dodatkowa pozycja na końcu (np. „Zadzwoń”), której nie da się wybrać. */
  children?: React.ReactNode
}) {
  const pathname = usePathname()
  const [tapped, setTapped] = useState<{ href: string; from: string } | null>(null)
  const barRef = useRef<HTMLDivElement>(null)
  const pillRef = useRef<HTMLSpanElement>(null)

  const current = items.find((i) => (i.exact ? pathname === i.href : pathname.startsWith(i.href)))?.href ?? null
  const active = tapped && tapped.from === pathname ? tapped.href : current

  // Podświetlenie dopasowane do słowa; ResizeObserver łapie obrót telefonu i doczytanie czcionki
  useEffect(() => {
    const bar = barRef.current
    const pill = pillRef.current
    if (!bar || !pill) return
    const place = () => {
      const el = bar.querySelector<HTMLElement>("[data-active=true]")
      pill.style.opacity = el ? "1" : "0"
      if (!el || !el.offsetWidth) return
      pill.style.width = `${el.offsetWidth}px`
      pill.style.transform = `translateX(${el.offsetLeft}px)`
    }
    place()
    const ro = new ResizeObserver(place)
    ro.observe(bar)
    bar.querySelectorAll("a").forEach((a) => ro.observe(a))
    return () => ro.disconnect()
  }, [active])

  return (
    <nav aria-label={label} className={`pointer-events-none fixed inset-x-0 bottom-(--bar-gap) px-1.5 min-[350px]:px-2.5 ${className}`}>
      <div ref={barRef} className="pl-szklo pointer-events-auto relative mx-auto flex h-15 max-w-md items-stretch rounded-full p-1">
        <span ref={pillRef} aria-hidden className="pl-szklo-wybor absolute inset-y-2.5 left-0 rounded-full opacity-0" />
        {items.map(({ href, label }) => (
          <Link
            key={href}
            href={href}
            prefetch={false}
            data-active={active === href}
            aria-current={current === href ? "page" : undefined}
            onClick={() => setTapped({ href, from: pathname })}
            className={`${GLASS_ITEM} ${active === href ? "font-semibold text-navy-600" : "font-medium text-gray-900"}`}
          >
            {label}
          </Link>
        ))}
        {children}
      </div>
    </nav>
  )
}

export const GLASS_ITEM =
  "relative flex flex-auto items-center justify-center rounded-full px-0.5 text-[12px] transition-[transform,color] duration-200 active:scale-90 min-[350px]:text-[13px] min-[375px]:px-1 min-[400px]:text-[14px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy-500"
