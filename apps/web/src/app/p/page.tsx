"use client"

import { useState } from "react"
import Image from "next/image"
import { useRouter } from "next/navigation"
import { OpenRememberedCode } from "@/components/app/RememberCode"
import { CARD } from "@/components/patient/card"
import { verifyAccessCode } from "@/lib/actions/patient-portal"

export default function PatientLoginPage() {
  const router = useRouter()
  const [code, setCode] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const trimmed = code.trim().toUpperCase()
    if (trimmed.length !== 8) {
      setError("Kod dostępu ma 8 znaków")
      return
    }
    setLoading(true)
    setError("")
    try {
      const ok = await verifyAccessCode(trimmed)
      if (!ok) {
        setError("Nie znaleziono pacjenta. Sprawdź kod.")
        setLoading(false)
        return
      }
      router.push(`/p/${trimmed}`)
    } catch {
      setError("Błąd połączenia. Spróbuj ponownie.")
      setLoading(false)
    }
  }

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center px-5 py-10">
      <OpenRememberedCode />
      <div className="flex items-center gap-2.5">
        <Image src="/logo.png" alt="" width={40} height={40} />
        <span className="font-brand text-[22px] font-semibold tracking-[-0.02em] text-gray-900">Para Leczy</span>
      </div>
      <h1 className="mt-10 text-[38px] font-semibold leading-[1.05] text-gray-900">Twój program ćwiczeń</h1>
      <p className="mt-3 text-[16px] leading-[24px] text-gray-600">Wpisz 8-znakowy kod od swojego fizjoterapeuty.</p>
      <form onSubmit={handleSubmit} className={`mt-7 ${CARD}`}>
        <label htmlFor="kod" className="text-[16px] font-medium text-gray-900">Kod dostępu</label>
        <input
          id="kod"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          maxLength={8}
          placeholder="AB3X7Y9Z"
          autoFocus
          autoComplete="off"
          autoCapitalize="characters"
          aria-invalid={!!error}
          aria-describedby={error ? "kod-blad" : undefined}
          className="mt-2 h-16 w-full rounded-[18px] border border-gray-300 px-5 text-center font-brand text-[26px] font-semibold uppercase tracking-[0.18em] text-gray-900 placeholder:text-gray-300 focus:border-navy-500 focus:outline-none focus:ring-2 focus:ring-navy-500/25"
        />
        {error && <p id="kod-blad" role="alert" className="mt-2.5 text-[15px] text-red-700">{error}</p>}
        <button
          type="submit"
          disabled={loading || code.trim().length < 8}
          className="mt-4 h-14 w-full rounded-full bg-navy-500 text-[17px] font-semibold text-white transition-colors hover:bg-navy-600 disabled:opacity-40"
        >
          {loading ? "Sprawdzam…" : "Wejdź"}
        </button>
      </form>
    </div>
  )
}
