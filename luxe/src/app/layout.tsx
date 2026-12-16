import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Jost } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/providers";
import { getCatalog } from "@/lib/server/db";
import { getSession } from "@/lib/server/auth";
import { getLocale } from "@/lib/server/locale";

const cormorant = Cormorant_Garamond({ subsets: ["latin", "cyrillic"], weight: ["300", "400", "500"], style: ["normal", "italic"], variable: "--font-cormorant", display: "swap" });
const jost = Jost({ subsets: ["latin", "cyrillic"], weight: ["300", "400", "500"], variable: "--font-jost", display: "swap" });

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title: { default: "LUXÉ — The Art of Fragrance", template: "%s · LUXÉ" },
  description: "Luxury and niche fragrances in Uzbekistan. Discover the art of extraordinary perfumes — delivered across Uzbekistan.",
  openGraph: { title: "LUXÉ — The Art of Fragrance", description: "Scent is your signature.", images: ["/hero-bottle.webp"], type: "website" },
  icons: { icon: "/favicon.svg" },
};

export const viewport: Viewport = { themeColor: "#0a0908", width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [locale, catalog, session] = await Promise.all([getLocale(), getCatalog(), getSession()]);
  return (
    <html lang={locale} className={`${cormorant.variable} ${jost.variable}`}>
      <body className="grain min-h-dvh bg-ink text-ivory">
        <Providers locale={locale} products={catalog.products} brands={catalog.brands} categories={catalog.categories} session={session}>
          {children}
        </Providers>
      </body>
    </html>
  );
}
