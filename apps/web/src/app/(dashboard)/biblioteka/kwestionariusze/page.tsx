import { ClipboardList } from "lucide-react"
import { getSurveys } from "@/lib/actions/surveys"
import { SurveysLibrary } from "@/components/surveys/SurveysLibrary"
import { LibraryTabs } from "@/components/library/LibraryTabs"

export default async function KwestionariuszePage() {
  const surveys = await getSurveys()

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[32px] font-semibold leading-[1.1] text-gray-900">Biblioteka</h1>
          <p className="text-sm text-gray-500 mt-1">
            {surveys.length > 0
              ? `${surveys.length} ${surveys.length === 1 ? "kwestionariusz" : surveys.length < 5 ? "kwestionariusze" : "kwestionariuszy"}`
              : "Kwestionariusze do oceny stanu pacjenta"}
          </p>
        </div>
      </div>

      <LibraryTabs />

      <SurveysLibrary surveys={surveys} />
    </div>
  )
}
