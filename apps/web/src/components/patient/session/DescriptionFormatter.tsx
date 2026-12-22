// Turns a clinician's plain-text exercise description into readable blocks
// (headers, bullets, numbered steps, tips) on the exercise screen.

export function isHeaderLine(line: string): boolean {
  const t = line.trim()
  // Całe zdanie („Ćwiczenie funkcjonalne wzmacniające…”) to nie nagłówek.
  if (!t || t.length < 5 || t.length > 70 || /[.!?]$/.test(t)) return false
  if (/^(ĆWICZENIE|PROGRAM|JAK |PRZY |ZASADA|KROK\s)/i.test(t) && t.length > 6) return true
  const letters = t.replace(/[^a-zA-ZąćęłńóśźżĄĆĘŁŃÓŚŹŻ]/g, "")
  const upper = t.replace(/[^ĄĆĘŁŃÓŚŹŻABCDEFGHIJKLMNOPQRSTUVWXYZ]/g, "")
  return letters.length > 4 && upper.length / letters.length > 0.62
}

/** Opisy mają nagłówki pisane WERSALIKAMI — pokazujemy je zwykłą pisownią. */
export function sentenceCase(t: string): string {
  if (t !== t.toLocaleUpperCase("pl-PL")) return t
  const low = t.toLocaleLowerCase("pl-PL")
  return low.charAt(0).toLocaleUpperCase("pl-PL") + low.slice(1)
}

export function DescriptionFormatter({ text }: { text: string }) {
  const nodes: React.ReactNode[] = []
  let k = 0

  for (const raw of text.split("\n")) {
    const line = raw.trim()
    if (!line) continue

    if (isHeaderLine(line)) {
      nodes.push(
        <p key={k++} className="pt-3 first:pt-0 text-[17px] font-semibold text-gray-900">
          {sentenceCase(line.replace(/:$/, ""))}
        </p>,
      )
      continue
    }

    if (line.startsWith("•") || /^[-–]\s/.test(line)) {
      nodes.push(
        <div key={k++} className="flex items-start gap-3">
          <span className="w-1.5 h-1.5 rounded-full bg-navy-500 mt-[10px] shrink-0" />
          <p className="text-[16px] leading-[25px] text-gray-700">{line.replace(/^[•\-–]\s*/, "")}</p>
        </div>,
      )
      continue
    }

    const num = line.match(/^(\d+)[.)]\s+(.+)/)
    if (num) {
      nodes.push(
        <div key={k++} className="flex items-start gap-3">
          <span className="w-5 shrink-0 font-brand text-[17px] font-semibold leading-[25px] tabular-nums text-navy-600">{num[1]}</span>
          <p className="text-[16px] leading-[25px] text-gray-700 flex-1">{num[2]}</p>
        </div>,
      )
      continue
    }

    if (/^(Wskazówka|Zasada|WAŻNE|Uwaga)[:\s]/i.test(line)) {
      nodes.push(
        <div key={k++} className="rounded-[16px] bg-gray-50 px-4 py-3">
          <p className="text-[16px] leading-[25px] text-gray-700">{line}</p>
        </div>,
      )
      continue
    }

    nodes.push(<p key={k++} className="text-[16px] leading-[25px] text-gray-700">{line}</p>)
  }

  return <div className="space-y-2.5">{nodes}</div>
}
