import type { Metadata, Viewport } from "next";
import { Bodoni_Moda, JetBrains_Mono, Manrope } from "next/font/google";
import { getSettings } from "@/lib/settings";
import { siteUrl } from "@/lib/utils";
import "./globals.css";

const bodoni = Bodoni_Moda({ subsets: ["latin"], variable: "--font-bodoni", style: ["normal", "italic"], display: "swap" });
const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono-jb", weight: ["400", "500"], display: "swap" });

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: `${s.name} — ${s.tagline}`, template: `%s · ${s.name}` },
    description: s.description,
    applicationName: s.name,
    keywords: ["luxury fashion", "designer clothing", "leather jackets", "tailoring", "evening wear", s.name],
    openGraph: { type: "website", siteName: s.name, locale: s.locale.replace("-", "_"), url: siteUrl() },
    twitter: { card: "summary_large_image" },
    alternates: { canonical: "/" },
    robots: { index: true, follow: true },
  };
}

export const viewport: Viewport = {
  themeColor: "#07060a",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const s = await getSettings();
  const brandVars = {
    "--brand-bg": s.colors.background,
    "--brand-fg": s.colors.foreground,
    "--brand-primary": s.colors.primary,
    "--brand-accent": s.colors.accent,
  } as React.CSSProperties;
  return (
    <html lang={s.locale.split("-")[0]} style={brandVars} className={`${bodoni.variable} ${manrope.variable} ${mono.variable}`} suppressHydrationWarning>
      <body className="bg-ink text-bone">{children}</body>
    </html>
  );
}
