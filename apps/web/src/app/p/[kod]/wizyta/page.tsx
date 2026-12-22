import { OrdoWidget } from "@/components/patient/OrdoWidget"
import { PatientPage } from "@/components/patient/PatientPage"

export default function WizytaPage() {
  return (
    <PatientPage title="Umów wizytę">
      <OrdoWidget />
    </PatientPage>
  )
}
