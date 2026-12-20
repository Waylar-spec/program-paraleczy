import Link from "next/link"
import { Check, ChevronRight, Dumbbell, Play } from "lucide-react"
import { Ring } from "./Ring"
import { HOME, exercisesWord } from "./format"

export type TodayProgram = {
  id: string
  name: string
  /** Np. „ACL · Faza 2: Wzmacnianie" dla programu z protokołu. */
  subtitle: string | null
  total: number
  doneToday: number
  thumbnails: { url: string; name: string }[]
}

export function TodayCard({ kod, programs }: { kod: string; programs: TodayProgram[] }) {
  if (programs.length === 0) {
    return (
      <section className="rounded-[26px] p-6 text-center" style={{ background: HOME.card }}>
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full" style={{ background: HOME.cardSoft }}>
          <Dumbbell size={20} color={HOME.text2} />
        </div>
        <p className="text-[15px] font-semibold text-white">Nie masz jeszcze aktywnego programu</p>
        <p className="mt-1 text-[13px]" style={{ color: HOME.text2 }}>
          Fizjoterapeuta wkrótce przypisze Ci ćwiczenia.
        </p>
      </section>
    )
  }

  const total = programs.reduce((s, p) => s + p.total, 0)
  const done = programs.reduce((s, p) => s + Math.min(p.doneToday, p.total), 0)
  const allDone = total > 0 && done >= total
  const next = programs.find((p) => p.doneToday < p.total) ?? null
  const left = total - done
  const hero = next ?? programs[0]

  return (
    <section className="overflow-hidden rounded-[26px]" style={{ background: HOME.card }} aria-labelledby="today-title">
      <div className="flex items-center gap-4 p-5 pb-4">
        <Ring size={64} stroke={5} progress={total ? done / total : 0} color={allDone ? HOME.success : HOME.accent}>
          <span className="text-[15px] font-semibold tabular-nums text-white">
            {done}
            <span style={{ color: HOME.text3 }}>/{total}</span>
          </span>
        </Ring>
        <div className="min-w-0 flex-1">
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em]" style={{ color: HOME.text3 }}>
            Dziś
          </p>
          <h2 id="today-title" className="mt-1 text-[19px] font-semibold leading-tight tracking-[-0.02em] text-white">
            {allDone
              ? "Wszystko zrobione"
              : done === 0
                ? `${total} ${exercisesWord(total)} na dziś`
                : `Zostało ${left} ${exercisesWord(left)}`}
          </h2>
          <p className="mt-1 text-[13px]" style={{ color: HOME.text2 }}>
            {allDone ? "Świetna robota — do jutra!" : done === 0 ? "Zacznij, kiedy masz chwilę" : "Dobrze idzie, dokończ serię"}
          </p>
        </div>
      </div>

      {hero.thumbnails.length > 0 && (
        <div className="flex gap-2 overflow-x-auto px-5 pb-4 [scrollbar-width:none]">
          {hero.thumbnails.map((t, i) => (
            // eslint-disable-next-line @next/next/no-img-element -- miniatury z różnych hostów (Supabase/CDN mediów)
            <img
              key={i}
              src={t.url}
              alt={t.name}
              loading="lazy"
              className="h-16 w-16 shrink-0 rounded-xl object-cover"
              style={{ background: HOME.cardSoft }}
            />
          ))}
        </div>
      )}

      <ul className="border-t border-white/[0.07]">
        {programs.map((p) => {
          const complete = p.total > 0 && p.doneToday >= p.total
          return (
            <li key={p.id} className="border-b border-white/[0.07] last:border-b-0">
              <Link
                href={`/p/${kod}/program/${p.id}`}
                prefetch={false}
                className="flex items-center gap-3 px-5 py-3.5 transition-colors hover:bg-white/[0.03] active:bg-white/[0.05]"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[15px] font-medium text-white">{p.name}</p>
                  <div className="mt-1.5 flex items-center gap-2.5">
                    <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${p.total ? Math.min(100, (p.doneToday / p.total) * 100) : 0}%`,
                          background: complete ? HOME.success : HOME.accent,
                        }}
                      />
                    </div>
                    <span className="shrink-0 text-[12px] tabular-nums" style={{ color: HOME.text2 }}>
                      {Math.min(p.doneToday, p.total)}/{p.total}
                    </span>
                  </div>
                  {p.subtitle && (
                    <p className="mt-1 truncate text-[12px]" style={{ color: HOME.text3 }}>
                      {p.subtitle}
                    </p>
                  )}
                </div>
                {complete ? (
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#4ADE80]/15">
                    <Check size={14} color={HOME.success} strokeWidth={3} />
                  </span>
                ) : (
                  <ChevronRight size={18} color={HOME.text3} className="shrink-0" />
                )}
              </Link>
            </li>
          )
        })}
      </ul>

      {next && (
        <div className="p-4 pt-3">
          <Link
            href={`/p/${kod}/program/${next.id}`}
            prefetch={false}
            className="flex h-12 items-center justify-center gap-2 rounded-full text-[15px] font-semibold text-white transition-transform active:scale-[0.98]"
            style={{ background: HOME.accent }}
          >
            <Play size={14} fill="#fff" strokeWidth={0} />
            {done === 0 ? "Ćwicz teraz" : "Kontynuuj"}
            {programs.length > 1 && <span className="font-normal text-white/75">· {next.name}</span>}
          </Link>
        </div>
      )}
    </section>
  )
}
