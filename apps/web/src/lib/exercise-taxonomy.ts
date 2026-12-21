// Jedyne źródło wartości okolicy ciała i kategorii ćwiczeń.
// Baza ćwiczeń jest uporządkowana do tych list (apps/web/porzadek-cwiczen.mjs);
// formularze muszą proponować dokładnie te same wartości, bo filtry biblioteki
// budują się z danych i każdy wariant pisowni stałby się osobnym filtrem.

export const BODY_PARTS = [
  "Bark",
  "Biodro",
  "Całe ciało",
  "Kolano",
  "Kręgosłup lędźwiowy",
  "Kręgosłup piersiowy",
  "Kręgosłup szyjny",
  "Łokieć",
  "Ręka / Nadgarstek",
  "Stopa / Kostka",
] as const

export const EXERCISE_CATEGORIES = [
  "Siła",
  "Stabilizacja",
  "Mobilność",
  "Rozciąganie",
  "Propriocepcja",
  "Pliometria",
  "Kardio",
  "Neurodynamika",
  "Rolowanie",
  "Oddech i relaksacja",
  "Edukacja",
] as const
