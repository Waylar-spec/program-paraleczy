import type { NextConfig } from "next";

// Nagłówki bezpieczeństwa dla wszystkich odpowiedzi. CSP celowo pominięte —
// strona osadza Vimeo/YouTube/Ordo i wymaga osobnego przeglądu (docs/audyt/AUDYT_KODU.md).
const securityHeaders = [
  // Nikt obcy nie osadzi panelu w ramce (clickjacking); własne strony w iframe nadal działają
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Kod pacjenta jest w ścieżce /p/[kod] — do obcych domen idzie tylko origin, nigdy pełny URL
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Strict-Transport-Security", value: "max-age=31536000" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "img.youtube.com" },
      { protocol: "https", hostname: "i.ytimg.com" },
      { protocol: "https", hostname: "vumbnail.com" },
      { protocol: "https", hostname: "xehgkblqiixwhnhjupuv.supabase.co" },
      { protocol: "https", hostname: "i.vimeocdn.com" },
    ],
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // Panel pacjenta nie może trafić do wyszukiwarek (robots.txt to tylko prośba)
      { source: "/p/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
    ];
  },
};

export default nextConfig;
