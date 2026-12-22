/** Zwykła podstrona portalu pacjenta: szerokość, tytuł i krótki opis. */
export function PatientPage({ title, lead, children }: { title: string; lead?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-2xl px-5 pb-14 pt-9 lg:pt-12">
      <h1 className="text-[34px] font-semibold leading-[1.08] text-gray-900 lg:text-[44px]">{title}</h1>
      {lead ? <p className="mt-2.5 text-[16px] leading-[24px] text-gray-600">{lead}</p> : null}
      <div className="mt-8">{children}</div>
    </div>
  )
}
