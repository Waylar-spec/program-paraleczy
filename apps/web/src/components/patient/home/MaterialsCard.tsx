import { ChevronRight } from "lucide-react"
import { HOME } from "./format"
import type { Material } from "./materials"

/** Lista przewodników PDF i linków (ekran startowy i „Edukacja"). */
export function MaterialsCard({ materials }: { materials: Material[] }) {
  return (
    <ul className="overflow-hidden rounded-[22px]" style={{ background: HOME.card }}>
      {materials.map((m) => (
        <li key={m.id} className="border-b border-white/[0.07] last:border-b-0">
          <a
            href={m.url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-3 px-5 py-3.5 transition-colors hover:bg-white/[0.04]"
          >
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-medium leading-snug text-white">{m.name}</span>
              <span className="mt-0.5 block text-[13px]" style={{ color: HOME.text2 }}>{m.kind}</span>
            </span>
            <ChevronRight size={18} color={HOME.text3} className="shrink-0" />
          </a>
        </li>
      ))}
    </ul>
  )
}
