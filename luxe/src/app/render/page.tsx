import { notFound } from "next/navigation";
import { db } from "@/lib/server/db";
import RenderClient from "./render-client";

/** Internal render studio — only available in development or when ENABLE_RENDER_ROUTE=1. */
export default async function RenderPage({ searchParams }: { searchParams: Promise<{ slug?: string; angle?: string; hero?: string }> }) {
  if (process.env.NODE_ENV === "production" && process.env.ENABLE_RENDER_ROUTE !== "1") notFound();
  const sp = await searchParams;
  const products = await db.list("products");
  const idx = products.findIndex((p) => p.slug === sp.slug);
  const p = products[idx];
  return <RenderClient style={p?.bottle ?? null} angle={Number(sp.angle ?? 0)} label={p ? `Nº ${String(idx + 1).padStart(2, "0")}` : "LUXÉ"} />;
}
