"use client"

import { useState } from "react"
import { ShoppingCart } from "lucide-react"
import { LIST_CARD } from "@/components/patient/card"

type PortalSupplement = {
  id: string
  notes: string | null
  name: string
  product_type: string | null
  image_url: string | null
  price: number | null
  affiliate_url: string
}

interface Props {
  supplements: PortalSupplement[]
  /** Link do koszyka Formeds ze wszystkimi produktami i rabatem (lib/formeds.ts). */
  cart?: { url: string; count: number } | null
}

const CODES = [
  {
    code: "PARALECZY20",
    label: "-20% na wszystko",
    description: "Bez łączenia z innymi promocjami",
  },
  {
    code: "PARALECZY",
    label: "Darmowa dostawa",
    description: "Łączy się z promocjami i zestawami",
  },
]

function CouponRow({ code, label, description }: (typeof CODES)[0]) {
  const [copied, setCopied] = useState(false)

  function copy() {
    navigator.clipboard.writeText(code).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }

  return (
    <li className="flex items-center gap-4 py-4">
      <div className="min-w-0 flex-1">
        <p className="text-[17px] font-semibold text-gray-900">{code}</p>
        <p className="mt-0.5 text-[15px] leading-[21px] text-gray-600">{label}. {description}.</p>
      </div>
      <button
        type="button"
        onClick={copy}
        className={`h-11 shrink-0 rounded-full border px-5 text-[15px] font-medium transition-colors ${
          copied ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-gray-300 text-gray-900 hover:bg-gray-50"
        }`}
      >
        {copied ? "Skopiowano" : "Kopiuj"}
      </button>
    </li>
  )
}

const zl = (v: number) => `${v.toFixed(2).replace(".", ",")} zł`

export function SupplementsPortalSection({ supplements, cart }: Props) {
  const total = supplements.reduce((sum, s) => sum + (s.price ?? 0), 0)
  return (
    <div>
      <ul className={LIST_CARD}>
        {supplements.map((s) => (
          <li key={s.id}>
            <a href={s.affiliate_url} target="_blank" rel="noopener noreferrer" className="group flex items-center gap-4 py-4">
              <span className="flex h-[72px] w-[72px] shrink-0 items-center justify-center overflow-hidden rounded-[14px] bg-gray-100">
                {s.image_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={s.image_url} alt="" className="h-full w-full object-cover" />
                ) : (
                  <ShoppingCart size={22} className="text-gray-400" />
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[16px] font-medium leading-[22px] text-gray-900 group-hover:text-navy-600">{s.name}</span>
                {s.notes ? <span className="mt-1 block text-[15px] leading-[21px] text-gray-600">{s.notes}</span> : null}
                {s.price !== null ? (
                  <span className="mt-1 block text-[15px] tabular-nums text-gray-600">
                    <span className="font-semibold text-gray-900">{zl(s.price * 0.8)}</span> z kodem, bez kodu {zl(s.price)}
                  </span>
                ) : null}
              </span>
              <span className="shrink-0 text-[16px] font-semibold text-navy-600">Kup</span>
            </a>
          </li>
        ))}
      </ul>

      {/* Wszystko naraz do koszyka */}
      {cart && supplements.length > 1 && (
        <div className="mt-6">
          <a
            href={cart.url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex h-14 items-center justify-center rounded-full bg-navy-500 px-6 text-[17px] font-semibold text-white transition-colors hover:bg-navy-600"
          >
            Kup wszystkie
          </a>
          <p className="mt-2.5 text-center text-[15px] leading-[21px] text-gray-600">
            {cart.count} {cart.count < 5 ? "produkty" : "produktów"} w koszyku Formeds, rabat 20% już naliczony
            {total > 0 && `, około ${zl(total * 0.8)}`}
          </p>
        </div>
      )}

      <section className="mt-10">
        <h2 className="text-[20px] font-semibold text-gray-900">Twoje kody rabatowe na formeds.pl</h2>
        <ul className={`mt-3 ${LIST_CARD}`}>{CODES.map((c) => <CouponRow key={c.code} {...c} />)}</ul>
      </section>
    </div>
  )
}
