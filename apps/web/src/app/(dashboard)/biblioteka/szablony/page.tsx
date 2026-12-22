import { getTemplatePhaseLinks, getTemplates } from "@/lib/actions/templates"
import { NewTemplateModal } from "@/components/templates/NewTemplateModal"
import { TemplateSelector } from "@/components/templates/TemplateSelector"
import { plural } from "@/lib/analytics/alerts"
import { LibraryTabs } from "@/components/library/LibraryTabs"

export default async function SzablonyPage() {
  const templates = await getTemplates()
  const phaseLinks = await getTemplatePhaseLinks(templates.map((t) => t.id))

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[32px] font-semibold leading-[1.1] text-gray-900">Biblioteka</h1>
          <p className="text-sm text-gray-500 mt-1">
            {templates.length > 0
              ? `${templates.length} ${plural(templates.length, "szablon", "szablony", "szablonów")}`
              : "Twórz szablony ćwiczeń do wielokrotnego przypisywania pacjentom"}
          </p>
        </div>
        <NewTemplateModal />
      </div>

      <LibraryTabs />

      {templates.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <h2 className="text-[22px] font-semibold text-gray-900 mb-2">Brak szablonów</h2>
          <p className="text-sm text-gray-500 mb-6 max-w-sm">
            Stwórz szablon programu ćwiczeń, który możesz przypisywać wielu pacjentom.
          </p>
          <NewTemplateModal />
        </div>
      ) : (
        <TemplateSelector templates={templates} phaseLinks={phaseLinks} />
      )}
    </div>
  )
}
