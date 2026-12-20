/** 8-znakowy kod logowania pacjenta — bez znaków łatwych do pomylenia (0/O, 1/I). */
export function generateAccessCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
  // Kod jest jedynym „hasłem” pacjenta, więc losujemy kryptograficznie (Math.random da się przewidzieć).
  // 32 znaki dzielą 256 bez reszty — brak przekrzywienia rozkładu.
  const bytes = new Uint8Array(8)
  crypto.getRandomValues(bytes)
  return Array.from(bytes, (b) => chars[b % chars.length]).join("")
}
