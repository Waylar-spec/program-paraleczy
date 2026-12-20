/** Player palette, taken from the Fizjofy app so the two players feel like
 * one product. Kept here (not in Tailwind tokens) because only the guided
 * player is dark; the rest of the patient portal is light. */
export const P = {
  bg: "#000000",
  bgWarm: "#0d0f1a",
  card: "#171a2b",
  cardAlt: "#141727",
  sheet: "#121524",
  chip: "#222639",
  thumb: "#24283b",
  text2: "#888888",
  text3: "#6a6a6a",
  accent: "#2d6ae0",
  success: "#4ADE80",
  glass: "rgba(40,40,40,0.8)",
  sep: "rgba(255,255,255,0.09)",
} as const
