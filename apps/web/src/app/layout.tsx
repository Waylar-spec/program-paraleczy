import type { Metadata, Viewport } from "next";
import { DM_Sans, Geist_Mono, Outfit } from "next/font/google";
import "./globals.css";

// Czcionki marki Para Leczy, te same co na paraleczy.pl: Outfit w nagłówkach, DM Sans w tekście.
const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin", "latin-ext"],
  weight: ["500", "600", "700"],
});

const dmSans = DM_Sans({
  variable: "--font-dmsans",
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600", "700"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Program ćwiczeń – Para Leczy",
  description: "Platforma rehabilitacyjna dla fizjoterapeutów",
  robots: { index: false, follow: false },
};

// cover = strona sięga pod pasek „home” iPhone'a, a dolne menu samo zostawia na niego miejsce
export const viewport: Viewport = { viewportFit: "cover", themeColor: "#F5F5F7" };

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="pl"
      className={`${outfit.variable} ${dmSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
