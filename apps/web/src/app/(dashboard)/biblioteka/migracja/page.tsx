import Link from "next/link"
import { ArrowLeft, ArrowRight } from "lucide-react"
import { createServiceClient } from "@/lib/supabase/service"
import plan from "../../../../../media-migration/migracja.json"

export const dynamic = "force-dynamic"

type Row = { id: string; name: string; animated_gif_url: string | null; thumbnail_url: string | null; video_url: string | null; migration_status: string | null }

function Media({ gif, thumb, video, label }: { gif: string | null; thumb: string | null; video: string | null; label: string }) {
  const mp4 = gif?.includes(".mp4") ? gif : video?.includes(".mp4") ? video : null
  return (
    <div className="space-y-1">
      <div className="aspect-video w-56 rounded-lg overflow-hidden bg-gray-100 border border-gray-200">
        {mp4 ? (
          <video src={mp4} poster={thumb ?? undefined} className="w-full h-full object-contain" autoPlay muted loop playsInline preload="metadata" />
        ) : gif || thumb ? (
          <img src={(gif ?? thumb)!} alt="" className="w-full h-full object-contain" loading="lazy" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-xs text-gray-400">brak</div>
        )}
      </div>
      <p className="text-xs text-gray-400">{label}</p>
    </div>
  )
}

const source = (url: string | null) =>
  !url ? "—" : url.includes("physitrack") ? "Physitrack" : url.includes("fizjofy") ? "Twoje (Fizjofy)" : url.includes("vimeo") ? "Vimeo" : url.includes("supabase") ? "Supabase" : "inne"

export default async function MigracjaPage() {
  const sb = createServiceClient()
  const { data } = await sb
    .from("exercises")
    .select("id, name, animated_gif_url, thumbnail_url, video_url, migration_status")
    .in("name", plan.replace.map((r) => r.exercise_name))
  const current = new Map((data as Row[] | null ?? []).map((r) => [r.name, r]))
  const { count: staged } = await sb.from("exercises").select("id", { count: "exact", head: true }).eq("migration_status", "staged")
  const { count: migrated } = await sb.from("exercises").select("id", { count: "exact", head: true }).eq("migration_status", "migrated")
  const noLoop = plan.skipped.filter((s) => s.why !== "nie ćwiczenie")

  return (
    <div className="space-y-6 max-w-5xl">
      <Link href="/biblioteka" className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-800">
        <ArrowLeft size={14} /> Biblioteka
      </Link>
      <div>
        <h1 className="text-[32px] font-semibold leading-[1.1] text-gray-900">Migracja mediów</h1>
        <p className="text-sm text-gray-500 mt-1">
          Wersja testowa pokazuje ćwiczenia tak, jak będą wyglądać po migracji. Produkcja widzi stan obecny, dopóki migracja nie zostanie włączona.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-white rounded-[20px] border border-gray-200 p-4">
          <p className="text-[32px] font-semibold leading-[1.1] text-gray-900">{plan.replace.length}</p>
          <p className="text-sm text-gray-500">ćwiczeń dostaje Twoje wideo i głos</p>
        </div>
        <Link href="/biblioteka" className="bg-white rounded-[20px] border border-gray-200 p-4 hover:border-emerald-300">
          <p className="text-2xl font-semibold text-emerald-700">{staged ?? 0}</p>
          <p className="text-sm text-gray-500">nowych czeka (filtr „Nowe z migracji”)</p>
        </Link>
        <div className="bg-white rounded-[20px] border border-gray-200 p-4">
          <p className="text-[32px] font-semibold leading-[1.1] text-gray-900">{noLoop.length}</p>
          <p className="text-sm text-gray-500">bez wideo — do nagrania</p>
        </div>
      </div>
      {(migrated ?? 0) > 0 && (
        <p className="text-sm text-emerald-700 bg-emerald-50 rounded-lg px-3 py-2">Migracja włączona w produkcji ({migrated} ćwiczeń).</p>
      )}

      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-gray-700">Podmiana: teraz → po migracji</h2>
        <div className="bg-white rounded-[20px] border border-gray-200 divide-y divide-gray-100">
          {plan.replace.map((r) => {
            const now = current.get(r.exercise_name)
            return (
              <div key={r.exercise_name} className="p-4 flex items-start gap-4">
                <div className="w-52 shrink-0">
                  <p className="text-sm font-medium text-gray-900">{r.exercise_name}</p>
                  <p className="text-xs text-gray-400 mt-0.5">{r.slug}</p>
                </div>
                <Media gif={now?.animated_gif_url ?? null} thumb={now?.thumbnail_url ?? null} video={now?.video_url ?? null}
                  label={`teraz: ${source(now?.animated_gif_url ?? now?.video_url ?? now?.thumbnail_url ?? null)}`} />
                <ArrowRight size={16} className="text-gray-300 mt-14 shrink-0" />
                <div className="space-y-2">
                  <Media gif={r.animated_gif_url} thumb={r.thumbnail_url} video={null} label="po: Twoja pętla" />
                  {r.audio_cue_url ? <audio src={r.audio_cue_url} controls preload="none" className="h-8 w-56" /> : <p className="text-xs text-gray-400">bez głosu</p>}
                </div>
              </div>
            )
          })}
        </div>
      </section>

      <section className="space-y-2">
        <h2 className="text-sm font-semibold text-gray-700">Bez wideo w Fizjofy — do nagrania</h2>
        <p className="text-sm text-gray-600">{noLoop.map((s) => ("nazwa" in s && s.nazwa) || s.slug).join(", ")}</p>
      </section>
    </div>
  )
}
