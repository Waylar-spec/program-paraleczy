"use client"

import { useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("")
  const [error, setError] = useState("")
  const [sent, setSent] = useState(false)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError("")

    const supabase = createClient()
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/confirm?next=/ustaw-nowe-haslo`,
    })

    setLoading(false)
    if (error) {
      setError("Nie udało się wysłać linku. Spróbuj ponownie.")
      return
    }
    setSent(true)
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
            <h1 className="text-[34px] font-semibold leading-[1.1] text-gray-900">Zresetuj hasło</h1>
            <p className="mt-2 text-[16px] text-gray-600">
              {sent
                ? "Sprawdź swoją skrzynkę e-mail"
                : "Podaj adres e-mail, a wyślemy link do zresetowania hasła"}
            </p>
          </div>
          <div>
            {sent ? (
              <div className="space-y-4">
                <p className="text-sm text-gray-600">
                  Jeśli konto o adresie <span className="font-medium">{email}</span> istnieje, otrzymasz e-mail z linkiem do ustawienia nowego hasła.
                </p>
                <Link href="/login" className="text-sm text-navy-600 hover:underline">
                  Powrót do logowania
                </Link>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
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
                {error && <p className="text-sm text-red-600">{error}</p>}
                <Button type="submit" size="lg" className="h-14 w-full" disabled={loading}>
                  {loading ? "Wysyłanie..." : "Wyślij link resetujący"}
                </Button>
                <Link href="/login" className="block text-sm text-center text-gray-500 hover:text-gray-700">
                  Powrót do logowania
                </Link>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
