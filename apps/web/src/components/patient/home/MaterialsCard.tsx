"use client"

import { useState } from "react"
import dynamic from "next/dynamic"
import type { Material } from "./materials"

const PdfViewer = dynamic(() => import("../PdfViewer").then((m) => m.PdfViewer), { ssr: false })

const isPdf = (url: string) => /\.pdf(\?|#|$)/i.test(url)

/** Lista przewodników i linków (ekran startowy, program i „Edukacja”). PDF otwiera się na miejscu. */
export function MaterialsCard({ materials }: { materials: Material[] }) {
  const [open, setOpen] = useState<Material | null>(null)
  return (
    <>
      <ul className="divide-y divide-gray-200 border-y border-gray-200">
        {materials.map((m) => (
          <li key={m.id}>
            <a
              href={m.url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => {
                // Z Cmd/Ctrl zostaje zwykły link w nowej karcie.
                if (!isPdf(m.url) || e.metaKey || e.ctrlKey || e.shiftKey) return
                e.preventDefault()
                setOpen(m)
              }}
              className="group flex items-baseline gap-4 py-4"
            >
              <span className="min-w-0 flex-1 text-[16px] font-medium leading-[22px] text-gray-900 group-hover:text-navy-600">{m.name}</span>
              <span className="shrink-0 text-[15px] text-gray-600">{m.kind}</span>
            </a>
          </li>
        ))}
      </ul>
      {open && <PdfViewer name={open.name} url={open.url} onClose={() => setOpen(null)} />}
    </>
  )
}
