import { notFound } from "next/navigation"
import Link from "next/link"
import { ArrowLeft, Printer } from "lucide-react"
import { getTemplate } from "@/lib/actions/templates"
import { getExercises } from "@/lib/actions/exercises"
import { getEducationalContent } from "@/lib/actions/education"
import { getSurveys } from "@/lib/actions/surveys"
import { getSupplements } from "@/lib/actions/supplements"
import { TemplateEditor } from "@/components/templates/TemplateEditor"

export default async function SzablonPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const [template, exercises, allContent, allSurveys, allSupplements] = await Promise.all([getTemplate(id), getExercises(), getEducationalContent(), getSurveys(), getSupplements()])

  if (!template) notFound()

  const items = [...(template.program_template_items ?? [])].sort(
    (a: { order: number }, b: { order: number }) => a.order - b.order
  )

  const templateContent = [...(template.program_template_content ?? [])].sort(
    (a: { order: number }, b: { order: number }) => a.order - b.order
  )

  const templateSurveys = [...((template as any).program_template_surveys ?? [])].sort(
    (a: { order: number }, b: { order: number }) => a.order - b.order
  )

  const templateSupplements = (template as any).program_template_supplements ?? []

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/biblioteka/szablony"
          prefetch={false}
          className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 transition-colors"
        >
          <ArrowLeft size={14} />
          Szablony
        </Link>
        <Link
          href={`/drukuj/szablon/${id}`}
          prefetch={false}
          target="_blank"
          className="inline-flex items-center gap-2 h-8 px-3 rounded-full border border-gray-300 bg-white text-sm text-gray-600 hover:bg-gray-50 transition-colors"
        >
          <Printer size={14} />
          Drukuj / PDF
        </Link>
      </div>

      <div>
        <h1 className="text-[32px] font-semibold leading-[1.1] text-gray-900">{template.name}</h1>
        {template.description && (
          <p className="text-sm text-gray-500 mt-1">{template.description}</p>
        )}
        {template.body_part && (
          <span className="inline-block mt-2 text-xs text-gray-600 bg-white px-2.5 py-0.5 rounded-full">
            {template.body_part}
          </span>
        )}
      </div>

      <TemplateEditor templateId={id} items={items} exercises={exercises} allContent={allContent} templateContent={templateContent} allSurveys={allSurveys} templateSurveys={templateSurveys} allSupplements={allSupplements} templateSupplements={templateSupplements} />
    </div>
  )
}
