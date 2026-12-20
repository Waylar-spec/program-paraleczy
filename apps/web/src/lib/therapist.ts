/**
 * Fizjoterapeuta widoczny w czacie pacjenta (zdjęcie i podpis).
 * Na razie jeden gabinet = jeden terapeuta; przy współpracownikach przenieść do profilu klinicysty.
 */
export const THERAPIST = {
  name: "Wojciech Dymek",
  role: "Twój fizjoterapeuta",
  /** 192×192 WebP (~3 KB), wycięte z public/avatars — pokazywane jako kółko. */
  avatar: "/avatars/terapeuta.webp",
} as const
