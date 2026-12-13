import { Fragment, type ReactNode } from "react"

/**
 * Treść wiadomości z prostym formatowaniem — bez HTML-a, wszystko przez React (bezpieczne):
 *  • zachowane podziały linii i puste linie (akapity)
 *  • linie zaczynające się od „- ”, „* ” lub „• ” → punkty listy
 *  • **pogrubienie**
 *  • linki http(s):// i www. → klikalne
 */

const INLINE = /(\*\*[^*\n]+\*\*|https?:\/\/[^\s<]+|www\.[^\s<]+)/g

function renderInline(text: string, linkClass: string): ReactNode[] {
  return text.split(INLINE).map((part, i) => {
    if (!part) return null
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return <strong key={i} className="font-semibold">{part.slice(2, -2)}</strong>
    }
    if (/^(https?:\/\/|www\.)/.test(part)) {
      // Kropka/przecinek na końcu zdania nie należy do linku
      const m = part.match(/^(.*?)([.,;:!?)]+)?$/)
      const url = m?.[1] ?? part
      const tail = m?.[2] ?? ""
      const href = url.startsWith("www.") ? `https://${url}` : url
      return (
        <Fragment key={i}>
          <a href={href} target="_blank" rel="noopener noreferrer" className={`underline underline-offset-2 break-all ${linkClass}`}>
            {url}
          </a>
          {tail}
        </Fragment>
      )
    }
    return <Fragment key={i}>{part}</Fragment>
  })
}

export function MessageContent({ text, mine }: { text: string; mine: boolean }) {
  const linkClass = mine ? "text-white decoration-white/60" : "text-navy-600 decoration-navy-300"
  const lines = text.replace(/\r\n/g, "\n").split("\n")

  return (
    <div className="break-words">
      {lines.map((line, i) => {
        const bullet = line.match(/^\s*[-*•]\s+(.*)$/)
        if (bullet) {
          return (
            <div key={i} className="flex gap-2 pl-1">
              <span aria-hidden className="select-none">•</span>
              <span className="min-w-0">{renderInline(bullet[1], linkClass)}</span>
            </div>
          )
        }
        if (!line.trim()) return <div key={i} className="h-2.5" aria-hidden />
        return <div key={i}>{renderInline(line, linkClass)}</div>
      })}
    </div>
  )
}
