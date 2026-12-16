"use client";
import dynamic from "next/dynamic";
import type { BottleStyle } from "@/lib/types";
const RenderStage = dynamic(() => import("@/three/RenderStage"), { ssr: false });
export default function RenderClient({ style, angle, label }: { style: BottleStyle | null; angle: number; label: string }) {
  return (
    <div style={{ position: "fixed", inset: 0, background: "transparent", zIndex: 1000 }}>
      <RenderStage style={style ?? undefined} angle={angle} label={label} />
    </div>
  );
}
