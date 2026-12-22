"use client"

import { useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

export default function LoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError("")

    const supabase = createClient()
    const { error } = await supabase.auth.signInWithPassword({ email, password })

    if (error) {
      setError("Nieprawidłowy e-mail lub hasło")
      setLoading(false)
      return
    }

    router.push("/dzis")
    router.refresh()
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="w-full max-w-md px-5">
        <div className="mb-10 flex items-center gap-2.5">
          <Image src="/logo.png" alt="" width={36} height={36} />
          <span className="font-brand text-[20px] font-semibold tracking-[-0.02em] text-gray-900">Para Leczy</span>
        </div>

        <div className="rounded-[24px] bg-white p-6 sm:p-8">
          <div className="mb-7">
            <h1 className="text-[34px] font-semibold leading-[1.1] text-gray-900">Zaloguj się</h1>
            <p className="mt-2 text-[16px] text-gray-600">Wprowadź dane swojego konta</p>
          </div>
          <div>
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">E-mail</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="twoj@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoFocus
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Hasło</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <div className="flex justify-end">
                  <Link href="/zapomniane-haslo" className="text-sm text-navy-600 hover:underline">
                    Zapomniałeś hasła?
                  </Link>
                </div>
              </div>
              {error && (
                <p className="text-sm text-red-600">{error}</p>
              )}
              <Button type="submit" size="lg" className="h-14 w-full" disabled={loading}>
                {loading ? "Logowanie..." : "Zaloguj się"}
              </Button>
            </form>
          </div>
        </div>
      </div>
    </div>
  )
}
