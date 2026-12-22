// Szkielet w układzie strony pacjenta (2/3 sekcje + 1/3 panel boczny), żeby nic nie skakało po wczytaniu.
export default function PatientLoading() {
  return (
    <div className="space-y-6 animate-pulse" aria-busy="true" aria-label="Wczytywanie pacjenta">
      <div className="h-4 w-32 rounded bg-gray-100" />

      <div className="flex items-start justify-between">
        <div className="space-y-2">
          <div className="h-7 w-56 rounded-lg bg-gray-200" />
          <div className="h-4 w-44 rounded bg-gray-100" />
        </div>
        <div className="flex gap-2">
          <div className="h-9 w-28 rounded-lg bg-gray-100" />
          <div className="h-9 w-36 rounded-lg bg-gray-200" />
          <div className="h-9 w-20 rounded-lg bg-gray-100" />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 lg:gap-6">
        <div className="lg:col-span-2 space-y-4">
          {[28, 20, 44].map((h, i) => (
            <div key={i} className="bg-white rounded-[20px] border border-gray-200 p-5">
              <div className="h-5 w-48 rounded bg-gray-200 mb-4" />
              <div className="rounded-lg bg-gray-50" style={{ height: `${h * 4}px` }} />
            </div>
          ))}
        </div>
        <div className="space-y-4">
          <div className="bg-white rounded-[20px] border border-gray-200 p-5">
            <div className="h-4 w-32 rounded bg-gray-200 mb-3" />
            <div className="h-8 w-28 rounded-lg bg-gray-100" />
          </div>
          <div className="bg-white rounded-[20px] border border-gray-200 p-5 space-y-3">
            <div className="h-4 w-32 rounded bg-gray-200" />
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-4 w-full rounded bg-gray-100" />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
