/** 8-znakowy kod logowania pacjenta — bez znaków łatwych do pomylenia (0/O, 1/I). */
export function generateAccessCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
  return Array.from({ length: 8 }, () => chars[Math.floor(Math.random() * chars.length)]).join("")
}
