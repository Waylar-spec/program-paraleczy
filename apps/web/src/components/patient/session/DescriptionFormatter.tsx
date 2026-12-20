// Turns a clinician's plain-text exercise description into readable blocks
// (headers, bullets, numbered steps, tips) on the dark session screen.

function isHeaderLine(line: string): boolean {
  const t = line.trim()
  if (!t || t.length < 5) return false
  if (/^(ĆWICZENIE|PROGRAM|JAK |PRZY |ZASADA|KROK\s)/i.test(t) && t.length > 6) return true
  const letters = t.replace(/[^a-zA-ZąćęłńóśźżĄĆĘŁŃÓŚŹŻ]/g, "")
  const upper = t.replace(/[^ĄĆĘŁŃÓŚŹŻABCDEFGHIJKLMNOPQRSTUVWXYZ]/g, "")
  return letters.length > 4 && upper.length / letters.length > 0.62
}

export function DescriptionFormatter({ text }: { text: string }) {
  const nodes: React.ReactNode[] = []
  let k = 0

  for (const raw of text.split("\n")) {
    const line = raw.trim()
    if (!line) continue

    if (isHeaderLine(line)) {
      nodes.push(
        <p key={k++} className="pt-3 first:pt-0 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#888]">
          {line.replace(/:$/, "")}
        </p>,
      )
      continue
    }

    if (line.startsWith("•") || /^[-–]\s/.test(line)) {
      nodes.push(
        <div key={k++} className="flex items-start gap-3">
          <span className="w-1 h-1 rounded-full bg-[#6a6a6a] mt-[10px] shrink-0" />
          <p className="text-[14.5px] leading-[22px] text-[#c4c4c4]">{line.replace(/^[•\-–]\s*/, "")}</p>
        </div>,
      )
      continue
    }

    const num = line.match(/^(\d+)[.)]\s+(.+)/)
    if (num) {
      nodes.push(
        <div key={k++} className="flex items-start gap-3">
          <span className="w-[22px] h-[22px] rounded-full bg-[#242424] flex items-center justify-center shrink-0 mt-px">
            <span className="text-[11px] font-semibold text-white tabular-nums">{num[1]}</span>
          </span>
          <p className="text-[14.5px] leading-[22px] text-[#d4d4d4] flex-1">{num[2]}</p>
        </div>,
      )
      continue
    }

    if (/^(Wskazówka|Zasada|WAŻNE|Uwaga)[:\s]/i.test(line)) {
      nodes.push(
        <div key={k++} className="rounded-[12px] bg-[#1A1A1A] border-l-2 border-[#D8323C] px-3.5 py-2.5">
          <p className="text-[13.5px] leading-[20px] text-[#d4d4d4]">{line}</p>
        </div>,
      )
      continue
    }

    nodes.push(<p key={k++} className="text-[14.5px] leading-[22px] text-[#a3a3a3]">{line}</p>)
  }

  return <div className="space-y-2.5">{nodes}</div>
}
