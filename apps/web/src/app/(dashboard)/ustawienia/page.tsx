import { getPractitioner } from "@/lib/actions/practitioner"
import { InstallApp } from "@/components/app/InstallApp"
import { PractitionerSettingsForm } from "@/components/settings/PractitionerSettingsForm"

export default async function UstawieniaPage() {
  const practitioner = await getPractitioner()

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-[32px] font-semibold leading-[1.1] text-gray-900">Ustawienia konta</h1>
        <p className="text-sm text-gray-500 mt-1">Zarządzaj danymi swojej praktyki</p>
      </div>
      <PractitionerSettingsForm defaultValues={practitioner} />
      <InstallApp app="panel" always />
    </div>
  )
}
