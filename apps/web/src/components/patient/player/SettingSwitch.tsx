import { P } from "./theme"

/** Przełącznik ustawienia treningu (wybór zapamiętuje telefon pacjenta). */
export function SettingSwitch({ title, text, on, onToggle }: { title: string; text: string; on: boolean; onToggle: () => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={onToggle} className="flex w-full items-center gap-4 text-left active:opacity-80">
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-semibold text-white">{title}</span>
        <span className="mt-1 block text-[13.5px] leading-[1.45]" style={{ color: P.text2 }}>{text}</span>
      </span>
      <span className="h-[28px] w-[46px] shrink-0 rounded-full p-[3px] transition-colors" style={{ background: on ? P.accent : "rgba(255,255,255,0.18)" }}>
        <span className={`block h-[22px] w-[22px] rounded-full bg-white transition-transform ${on ? "translate-x-[18px]" : ""}`} />
      </span>
    </button>
  )
}
