/* eslint-disable @next/next/no-img-element -- mały statyczny plik WebP, next/image nic tu nie daje */
import { THERAPISTS, type TherapistId } from "@/lib/therapist"

/** Zdjęcie fizjoterapeuty w kółku. */
export function TherapistAvatar({ who, size = 36, className = "" }: { who: TherapistId; size?: number; className?: string }) {
  return (
    <img
      src={THERAPISTS[who].avatar}
      alt=""
      width={size}
      height={size}
      draggable={false}
      className={`rounded-full object-cover shrink-0 bg-gray-200 ${className}`}
      style={{ width: size, height: size }}
    />
  )
}
