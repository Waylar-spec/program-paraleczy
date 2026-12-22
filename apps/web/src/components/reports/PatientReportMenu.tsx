"use client"

import { ChevronDown, FileBarChart, FileSpreadsheet, ClipboardList } from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

/** Przycisk „Raport / Eksport” na profilu pacjenta: raport postępów do druku + pobranie danych (CSV). */
export function PatientReportMenu({ patientId }: { patientId: string }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className="inline-flex items-center gap-1.5 h-9 px-3 rounded-full border border-gray-300 bg-white text-gray-600 hover:bg-gray-50 hover:text-navy-600 transition-colors text-sm outline-none"
        title="Raport postępów i pobieranie danych pacjenta"
      >
        <FileBarChart size={16} />
        <span className="hidden sm:inline">Raport / Eksport</span>
        <ChevronDown size={14} className="opacity-60" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuItem
          className="gap-2 cursor-pointer"
          render={<a href={`/drukuj/raport/${patientId}`} target="_blank" rel="noopener" />}
        >
          <FileBarChart size={14} />
          Raport postępów (druk / PDF)
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          className="gap-2 cursor-pointer"
          render={<a href={`/api/export/pacjent/${patientId}?typ=logi`} download />}
        >
          <FileSpreadsheet size={14} />
          Pobierz dziennik ćwiczeń (CSV)
        </DropdownMenuItem>
        <DropdownMenuItem
          className="gap-2 cursor-pointer"
          render={<a href={`/api/export/pacjent/${patientId}?typ=kwestionariusze`} download />}
        >
          <ClipboardList size={14} />
          Pobierz odpowiedzi z kwestionariuszy (CSV)
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
