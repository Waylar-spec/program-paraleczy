/** Aplikacja pacjenta na ekranie głównym. `start` = adres, który otwiera ikona. */
export function patientManifest(start: string) {
  return Response.json(
    {
      id: start,
      name: "Para Leczy — ćwiczenia",
      short_name: "Para Leczy",
      description: "Twój program ćwiczeń i kontakt z fizjoterapeutą",
      lang: "pl",
      start_url: start,
      scope: "/p",
      display: "standalone",
      background_color: "#F5F5F7",
      theme_color: "#F5F5F7",
      icons: [
        { src: "/app/pacjent-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
        { src: "/app/pacjent-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
        { src: "/app/pacjent-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
      ],
    },
    { headers: { "Content-Type": "application/manifest+json; charset=utf-8" } },
  )
}
