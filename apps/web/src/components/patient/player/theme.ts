/** Player palette, taken from the Fizjofy app so the two players feel like
 * one product. Kept here (not in Tailwind tokens) because only the guided
 * player is dark; the rest of the patient portal is light. */
export const P = {
  bg: "#000000",
  bgWarm: "#150d0c",
  card: "#1A1A1A",
  cardAlt: "#161616",
  sheet: "#141414",
  chip: "#242424",
  thumb: "#262626",
  text2: "#888888",
  text3: "#6a6a6a",
  accent: "#D8323C",
  success: "#4ADE80",
  glass: "rgba(40,40,40,0.8)",
  sep: "rgba(255,255,255,0.09)",
} as const
