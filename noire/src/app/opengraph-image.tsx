import { ImageResponse } from "next/og";
import { getSettings } from "@/lib/settings";

export const alt = "NOIRÉ — Wear your identity";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const dynamic = "force-dynamic";

export default async function OpengraphImage() {
  const s = await getSettings();
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 72, background: `radial-gradient(ellipse 70% 60% at 75% 35%, ${s.colors.primary}66, transparent 70%), radial-gradient(ellipse 50% 40% at 10% 100%, ${s.colors.accent}33, transparent 70%), ${s.colors.background}`, color: s.colors.foreground, fontFamily: "serif" }}>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 26, letterSpacing: 8 }}>
          <span>{s.logoText}</span>
          <span style={{ fontSize: 18, opacity: 0.6, fontFamily: "monospace" }}>MAISON · PARIS</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", fontSize: 130, lineHeight: 0.9, textTransform: "uppercase", letterSpacing: -3 }}>
          <span>Wear your</span>
          <span style={{ color: s.colors.primary, fontStyle: "italic" }}>identity.</span>
        </div>
        <div style={{ display: "flex", fontSize: 24, opacity: 0.7 }}>{s.description.slice(0, 110)}</div>
      </div>
    ),
    size,
  );
}
