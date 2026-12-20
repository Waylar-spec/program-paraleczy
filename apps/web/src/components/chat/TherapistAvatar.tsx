/* eslint-disable @next/next/no-img-element -- mały statyczny plik WebP, next/image nic tu nie daje */
import { THERAPIST } from "@/lib/therapist"

/** Zdjęcie fizjoterapeuty w kółku (czat pacjenta). */
export function TherapistAvatar({ size = 36, className = "" }: { size?: number; className?: string }) {
  return (
    <img
      src={THERAPIST.avatar}
      alt={THERAPIST.name}
      width={size}
      height={size}
      draggable={false}
      className={`rounded-full object-cover shrink-0 bg-gray-200 ${className}`}
      style={{ width: size, height: size }}
    />
  )
}
