"use client"

import Link from "next/link"
import Image from "next/image"
import { usePathname, useRouter } from "next/navigation"
import { BookOpen, Users, MessageCircle, LogOut, Settings, ChevronsUpDown, SlidersHorizontal, LayoutDashboard, FileBarChart } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { cn } from "@/lib/utils"
import { ProgramBuilderButton } from "@/components/exercises/ProgramBuilderButton"
import { ProgramBuilderPanel } from "@/components/exercises/ProgramBuilderPanel"

const ACCENT = "#D8323C"

const navItems = [
  { href: "/dzis", label: "Dziś", short: "Dziś", icon: LayoutDashboard },
  { href: "/biblioteka", label: "Biblioteka", short: "Biblioteka", icon: BookOpen },
  { href: "/pacjenci", label: "Pacjenci", short: "Pacjenci", icon: Users },
  { href: "/komunikacja", label: "Komunikacja", short: "Czat", icon: MessageCircle },
  { href: "/raporty", label: "Raporty", short: "Raporty", icon: FileBarChart },
  { href: "/ustawienia", label: "Ustawienia", short: "Ustawienia", icon: SlidersHorizontal },
]

/** On phones the menu moves to a bottom tab bar; settings stay in the avatar menu. */
const mobileNav = navItems.filter((i) => i.href !== "/ustawienia")

interface TopbarProps {
  userName?: string
}

/**
 * Nawigacja klinicysty: od md boczny panel jak w aplikacji pacjenta
 * (layout dashboardu robi pod niego miejsce przez md:pl-60), na telefonie
 * górny pasek z logo + dolne zakładki.
 */
export function Topbar({ userName }: TopbarProps) {
  const pathname = usePathname()
  const router = useRouter()

  const initials = userName
    ? userName.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2)
    : "??"

  async function handleLogout() {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push("/login")
    router.refresh()
  }

  const userMenu = (side: "top" | "bottom") => (
    <DropdownMenuContent align={side === "top" ? "start" : "end"} side={side} className="w-52">
      <DropdownMenuItem className="gap-2 cursor-pointer" onClick={() => router.push("/ustawienia")}>
        <Settings size={14} />
        Ustawienia
      </DropdownMenuItem>
      <DropdownMenuSeparator />
      <DropdownMenuItem onClick={handleLogout} className="text-red-600 gap-2 cursor-pointer">
        <LogOut size={14} />
        Wyloguj się
      </DropdownMenuItem>
    </DropdownMenuContent>
  )

  return (
    <>
      {/* Rendered once for both layouts; portals itself to <body> */}
      <ProgramBuilderPanel />

      {/* Desktop / tablet: sidebar */}
      <aside
        aria-label="Nawigacja"
        className="hidden md:flex fixed inset-y-0 left-0 z-50 w-60 flex-col border-r border-white/[0.08] bg-[#150d0c]/95 backdrop-blur-md px-3 py-6"
      >
        <Link href="/dzis" prefetch={false} className="mb-6 flex items-center gap-2.5 px-3">
          <Image src="/logo.png" alt="" width={30} height={30} className="rounded-md bg-white/90 p-0.5" />
          <div className="min-w-0">
            <p className="text-[17px] font-semibold leading-none tracking-[-0.02em] text-white">
              Para <span style={{ color: ACCENT }}>Leczy</span>
            </p>
            <p className="mt-1 text-[12px] leading-none text-[#8a8a8a]">Panel fizjoterapeuty</p>
          </div>
        </Link>

        <div className="mb-5 px-1">
          <ProgramBuilderButton block />
        </div>

        <nav className="flex flex-col gap-1">
          {navItems.map(({ href, label, icon: Icon }) => {
            const active = pathname.startsWith(href)
            return (
              <Link
                key={href}
                href={href}
                prefetch={false}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] transition-colors hover:bg-white/[0.04]",
                  active ? "bg-white/[0.06] font-semibold" : "font-medium text-[#8a8a8a] hover:text-white",
                )}
                style={active ? { color: ACCENT } : undefined}
              >
                <Icon size={20} strokeWidth={active ? 2.4 : 2} />
                {label}
              </Link>
            )
          })}
        </nav>

        <DropdownMenu>
          <DropdownMenuTrigger className="mt-auto flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left outline-none transition-colors hover:bg-white/[0.04]">
            <Avatar className="w-8 h-8">
              <AvatarFallback className="bg-navy-100 text-navy-600 text-xs font-medium">{initials}</AvatarFallback>
            </Avatar>
            <span className="min-w-0 flex-1 truncate text-[13.5px] font-medium text-white">{userName}</span>
            <ChevronsUpDown size={14} className="text-[#8a8a8a]" />
          </DropdownMenuTrigger>
          {userMenu("top")}
        </DropdownMenu>
      </aside>

      {/* Phone: slim top bar */}
      <header className="md:hidden h-14 border-b border-gray-200 bg-white flex items-center px-4 gap-4 sticky top-0 z-50">
        <Link href="/dzis" prefetch={false} className="flex items-center gap-2 shrink-0">
          <Image src="/logo.png" alt="Para Leczy" width={28} height={28} className="rounded-md" />
          <span className="font-semibold text-gray-900 text-sm hidden min-[380px]:inline">Para Leczy</span>
        </Link>
        <div className="ml-auto flex items-center gap-3">
          <ProgramBuilderButton />
          <DropdownMenu>
            <DropdownMenuTrigger className="flex items-center outline-none">
              <Avatar className="w-7 h-7">
                <AvatarFallback className="bg-navy-100 text-navy-600 text-xs font-medium">{initials}</AvatarFallback>
              </Avatar>
            </DropdownMenuTrigger>
            {userMenu("bottom")}
          </DropdownMenu>
        </div>
      </header>

      {/* Phone: bottom tab bar */}
      <nav
        className="md:hidden fixed bottom-0 inset-x-0 z-50 bg-white border-t border-gray-200 flex"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        {mobileNav.map(({ href, short, icon: Icon }) => {
          const active = pathname.startsWith(href)
          return (
            <Link
              key={href}
              href={href}
              prefetch={false}
              className={cn(
                "flex-1 h-14 flex flex-col items-center justify-center gap-0.5 text-[10.5px] font-medium",
                active ? "text-navy-600" : "text-gray-500",
              )}
            >
              <Icon size={20} strokeWidth={active ? 2.2 : 1.8} />
              {short}
            </Link>
          )
        })}
      </nav>
    </>
  )
}
