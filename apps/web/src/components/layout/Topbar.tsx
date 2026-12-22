"use client"

import Link from "next/link"
import Image from "next/image"
import { usePathname, useRouter } from "next/navigation"
import { LogOut, Settings, ChevronsUpDown } from "lucide-react"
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

const navItems = [
  { href: "/dzis", label: "Dziś", short: "Dziś" },
  { href: "/biblioteka", label: "Biblioteka", short: "Biblioteka" },
  { href: "/pacjenci", label: "Pacjenci", short: "Pacjenci" },
  { href: "/komunikacja", label: "Komunikacja", short: "Czat" },
  { href: "/raporty", label: "Raporty", short: "Raporty" },
  { href: "/ustawienia", label: "Ustawienia", short: "Ustawienia" },
]

/** On phones the menu moves to a bottom tab bar; settings stay in the avatar menu. */
const mobileNav = navItems.filter((i) => i.href !== "/ustawienia")

interface TopbarProps {
  userName?: string
}

/**
 * Nawigacja klinicysty: od md boczny panel, same słowa, jak w aplikacji pacjenta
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
        className="fixed inset-y-0 left-0 z-50 hidden w-60 flex-col border-r border-gray-200 bg-white px-4 py-7 md:flex"
      >
        <Link href="/dzis" prefetch={false} className="mb-7 flex items-center gap-2.5 px-4">
          <Image src="/logo.png" alt="" width={32} height={32} />
          <span className="font-brand text-[20px] font-semibold tracking-[-0.02em] text-gray-900">Para Leczy</span>
        </Link>

        <div className="mb-6">
          <ProgramBuilderButton block />
        </div>

        <nav className="flex flex-col gap-1">
          {navItems.map(({ href, label }) => {
            const active = pathname.startsWith(href)
            return (
              <Link
                key={href}
                href={href}
                prefetch={false}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "rounded-full px-4 py-2.5 text-[16px] transition-colors",
                  active ? "bg-navy-50 font-semibold text-navy-600" : "font-medium text-gray-700 hover:bg-gray-50 hover:text-gray-900",
                )}
              >
                {label}
              </Link>
            )
          })}
        </nav>

        <DropdownMenu>
          <DropdownMenuTrigger className="mt-auto flex w-full items-center gap-3 rounded-full px-3 py-2 text-left outline-none transition-colors hover:bg-gray-50 focus-visible:ring-2 focus-visible:ring-navy-500">
            <Avatar className="w-8 h-8">
              <AvatarFallback className="bg-navy-100 text-navy-600 text-xs font-medium">{initials}</AvatarFallback>
            </Avatar>
            <span className="min-w-0 flex-1 truncate text-[15px] font-medium text-gray-900">{userName}</span>
            <ChevronsUpDown size={14} className="text-gray-500" />
          </DropdownMenuTrigger>
          {userMenu("top")}
        </DropdownMenu>
      </aside>

      {/* Phone: slim top bar */}
      <header className="md:hidden h-14 border-b border-gray-200 bg-white flex items-center px-4 gap-4 sticky top-0 z-50">
        <Link href="/dzis" prefetch={false} className="flex items-center gap-2 shrink-0">
          <Image src="/logo.png" alt="Para Leczy" width={28} height={28} className="rounded-md" />
          <span className="hidden font-brand text-[17px] font-semibold text-gray-900 min-[380px]:inline">Para Leczy</span>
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
        {mobileNav.map(({ href, short }) => {
          const active = pathname.startsWith(href)
          return (
            <Link
              key={href}
              href={href}
              prefetch={false}
              className={cn(
                "flex h-14 flex-auto items-center justify-center px-1 text-[14px]",
                active ? "font-semibold text-navy-600" : "font-medium text-gray-700",
              )}
            >
              {short}
            </Link>
          )
        })}
      </nav>
    </>
  )
}
