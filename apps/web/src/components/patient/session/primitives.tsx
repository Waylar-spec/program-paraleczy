"use client"

// Dark building blocks ported from the Fizjofy app (lib/theme.ts,
// GridBackground, GlassButton, PillButton, SectionHeader).

import { useEffect, useState } from "react"
import Link from "next/link"
import { ChevronDown, ChevronLeft, type LucideIcon } from "lucide-react"

export const C = {
  bg: "#150d0c",
  card: "#1A1A1A",
  cardAlt: "#161616",
  chip: "#242424",
  text2: "#888888",
  text3: "#6a6a6a",
  sep: "rgba(255,255,255,0.09)",
  accent: "#D8323C",
  success: "#4ADE80",
} as const

/** Full-viewport dark backdrop with a very faint 34 px grid. It is fixed and
 * sits under the page content, so it also covers the light layout wrapper
 * (and its bottom padding) around the patient portal. Content placed after
 * it must be positioned (e.g. `relative`) to paint on top. */
export function DarkBackdrop() {
  return (
    <div
      aria-hidden
      className="fixed inset-0 pointer-events-none"
      style={{
        backgroundColor: C.bg,
        backgroundImage:
          "linear-gradient(rgba(255,255,255,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.05) 1px, transparent 1px)",
        backgroundSize: "34px 34px",
      }}
    />
  )
}

/** Round frosted button floating over imagery (back, close). */
export function GlassButton({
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
  const cls =
    "pointer-events-auto w-[38px] h-[38px] rounded-full flex items-center justify-center text-white bg-[rgba(30,30,30,0.55)] backdrop-blur-md active:opacity-80 transition-opacity"
  const inner = <Icon size={17} strokeWidth={2.2} />
  if (href) {
    return <Link href={href} prefetch={false} aria-label={label} className={cls}>{inner}</Link>
  }
  return <button type="button" onClick={onClick} aria-label={label} className={cls}>{inner}</button>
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

/** Fixed top bar: just the glass back button over the hero, then a dark
 * frosted strip with the title once the hero has scrolled away. */
export function TopBar({
  title,
  solid,
  back,
}: {
  title: string
  solid: boolean
  back: { label: string; href?: string; onClick?: () => void }
}) {
  return (
    <div className="fixed inset-x-0 top-0 z-20 pointer-events-none">
      <div
        className={`mx-auto max-w-[480px] h-[58px] px-5 flex items-center gap-3 transition-colors duration-200 ${
          solid ? "bg-[rgba(21,13,12,0.86)] backdrop-blur-md border-b border-white/[0.06]" : ""
        }`}
      >
        <GlassButton icon={ChevronLeft} label={back.label} href={back.href} onClick={back.onClick} />
        <p
          className={`flex-1 min-w-0 truncate text-[15px] font-semibold tracking-[-0.2px] text-white transition-opacity duration-200 ${
            solid ? "opacity-100" : "opacity-0"
          }`}
        >
          {title}
        </p>
      </div>
    </div>
  )
}

type PillVariant ="white" | "dark" | "accent"

/** 54 px pill, Fizjofy's primary call to action. */
export function PillButton({
  children,
  onClick,
  variant = "white",
  className = "",
  height = 54,
}: {
  children: React.ReactNode
  onClick?: () => void
  variant?: PillVariant
  className?: string
  height?: number
}) {
  const look =
    variant === "white"
      ? "bg-white text-black"
      : variant === "accent"
        ? "bg-[#D8323C] text-white"
        : "bg-[#242424] text-white"
  return (
    <button
      type="button"
      onClick={onClick}
      style={{ height }}
      className={`w-full rounded-full px-5 flex items-center justify-center gap-2 text-[15.5px] font-semibold active:opacity-80 transition-opacity ${look} ${className}`}
    >
      {children}
    </button>
  )
}

/** White pill pinned above the patient bottom nav (h-14), with a fade so the
 * list scrolls away underneath it. */
export function BottomActionBar({ children }: { children: React.ReactNode }) {
  return (
    <div className="fixed inset-x-0 bottom-14 z-20 pointer-events-none lg:bottom-0 lg:left-60">
      <div
        className="mx-auto max-w-[480px] px-5 pt-10 pb-3.5 lg:pb-6"
        style={{ background: `linear-gradient(to bottom, rgba(21,13,12,0), ${C.bg} 58%)` }}
      >
        <div className="pointer-events-auto flex flex-col gap-2.5">{children}</div>
      </div>
    </div>
  )
}

export function SectionTitle({ title, aside }: { title: string; aside?: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between px-5">
      <h2 className="text-[20px] font-semibold tracking-[-0.5px] text-white">{title}</h2>
      {aside ? <span className="text-[13px] font-medium text-[#888]">{aside}</span> : null}
    </div>
  )
}

/** Dark card with a tappable header that folds its body open. */
export function Collapsible({
  icon: Icon,
  title,
  subtitle,
  iconColor = "#fff",
  defaultOpen = false,
  children,
}: {
  icon: LucideIcon
  title: string
  subtitle?: string
  iconColor?: string
  defaultOpen?: boolean
  children: React.ReactNode
}) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div className="rounded-[14px] bg-[#1A1A1A] overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="w-full flex items-center gap-3 px-4 py-3.5 text-left"
      >
        <span className="w-8 h-8 rounded-full bg-[#242424] flex items-center justify-center shrink-0">
          <Icon size={15} style={{ color: iconColor }} />
        </span>
        <span className="flex-1 min-w-0">
          <span className="block text-[14.5px] font-medium text-white leading-tight">{title}</span>
          {subtitle ? <span className="block text-[12.5px] text-[#888] mt-0.5 truncate">{subtitle}</span> : null}
        </span>
        <ChevronDown
          size={16}
          className={`text-[#6a6a6a] shrink-0 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
        />
      </button>
      {open ? <div className="px-4 pb-4 pt-0.5">{children}</div> : null}
    </div>
  )
}

/** Body copy inside dark cards; keeps the clinician's line breaks. */
export function Prose({ children }: { children: React.ReactNode }) {
  return <p className="text-[14px] leading-[21px] text-[#a3a3a3] whitespace-pre-line">{children}</p>
}
