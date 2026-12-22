import { BackButton, PrintButton } from "./PrintButton"

export function PrintBar() {
  return (
    <div className="fixed right-4 top-4 z-50 flex gap-2 print:hidden">
      <BackButton />
      <PrintButton />
    </div>
  )
}
