"use client"

import { BookOpen, ExternalLink, FileText, Info, ShieldCheck, Target } from "lucide-react"
import { Collapsible, Prose, SectionTitle } from "./primitives"
import { contentOf, plural, type ContentItem, type PhaseInfo } from "./model"

/** Body areas the routine works on, as chips (Fizjofy "Obszary"). */
export function AreaChips({ areas }: { areas: string[] }) {
  if (areas.length === 0) return null
  return (
    <section className="mt-9">
      <SectionTitle title="Obszary, które poprawisz" />
      <div className="flex flex-wrap gap-[9px] px-5 mt-4">
        {areas.map((a) => (
          <span key={a} className="rounded-full bg-[#1A1A1A] px-[15px] py-[10px] text-[13.5px] font-medium text-white">
            {a}
          </span>
        ))}
      </div>
    </section>
  )
}

/** The protocol phase this program belongs to, folded into cards. */
export function PhaseSections({ phase }: { phase: NonNullable<PhaseInfo> }) {
  const hasAny = phase.description || phase.goals || phase.patient_intro || phase.rules
  if (!hasAny) return null
  const weeks = phase.duration_weeks
  return (
    <section className="mt-9">
      <SectionTitle
        title="Twoja faza"
        aside={weeks ? `${weeks} ${plural(weeks, "tydzień", "tygodnie", "tygodni")}` : undefined}
      />
      <p className="px-5 mt-1 text-[13px] leading-[19px] text-[#888]">
        {phase.name}
        {phase.protocolName ? ` · ${phase.protocolName}` : ""}
      </p>
      <div className="px-5 mt-4 space-y-2.5">
        {phase.description ? (
          <Collapsible icon={Info} title="O tej fazie">
            <Prose>{phase.description}</Prose>
          </Collapsible>
        ) : null}
        {phase.goals ? (
          <Collapsible icon={Target} title="Cele fazy">
            <Prose>{phase.goals}</Prose>
          </Collapsible>
        ) : null}
        {phase.patient_intro ? (
          <Collapsible icon={BookOpen} title="Co cię czeka">
            <Prose>{phase.patient_intro}</Prose>
          </Collapsible>
        ) : null}
        {phase.rules ? (
          <Collapsible icon={ShieldCheck} title="Zasady" iconColor="#D8323C">
            <Prose>{phase.rules}</Prose>
          </Collapsible>
        ) : null}
      </div>
    </section>
  )
}

/** PDFs and links attached to the program. */
export function MaterialsSection({ content }: { content?: ContentItem[] }) {
  const rows = (content ?? [])
    .slice()
    .sort((a, b) => a.order - b.order)
    .map((pc) => ({ id: pc.id, c: contentOf(pc) }))
    .filter((r) => r.c)
  if (rows.length === 0) return null
  return (
    <section className="mt-9">
      <SectionTitle title="Materiały" aside={rows.length} />
      <div className="px-5 mt-2">
        {rows.map(({ id, c }) => {
          const url = c!.file_url ?? c!.external_url
          const isLink = c!.type === "link"
          return (
            <a
              key={id}
              href={url ?? "#"}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3.5 py-[11px] active:opacity-70 transition-opacity"
            >
              <span className="w-[66px] h-[46px] rounded-[7px] bg-[#1A1A1A] flex items-center justify-center shrink-0">
                {isLink ? <ExternalLink size={17} className="text-[#888]" /> : <FileText size={17} className="text-[#888]" />}
              </span>
              <span className="flex-1 min-w-0">
                <span className="block text-[14.5px] leading-[19px] font-medium text-white line-clamp-2">{c!.name}</span>
                <span className="block text-[12.5px] text-[#888] mt-0.5">
                  {c!.type === "pdf" ? "PDF" : isLink ? "Link" : c!.type}
                </span>
              </span>
              <ExternalLink size={14} className="text-[#666] shrink-0" />
            </a>
          )
        })}
      </div>
    </section>
  )
}
