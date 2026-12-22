import type { Material } from "./materials"

/** Lista przewodników PDF i linków (ekran startowy i „Edukacja”). */
export function MaterialsCard({ materials }: { materials: Material[] }) {
  return (
    <ul className="divide-y divide-gray-200 border-y border-gray-200">
      {materials.map((m) => (
        <li key={m.id}>
          <a href={m.url} target="_blank" rel="noopener noreferrer" className="group flex items-baseline gap-4 py-4">
            <span className="min-w-0 flex-1 text-[16px] font-medium leading-[22px] text-gray-900 group-hover:text-navy-600">{m.name}</span>
            <span className="shrink-0 text-[15px] text-gray-600">{m.kind}</span>
          </a>
        </li>
      ))}
    </ul>
  )
}
