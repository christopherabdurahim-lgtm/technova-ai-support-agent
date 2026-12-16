import { Suspense } from "react";
import type { Metadata } from "next";
import { CollectionView } from "@/components/collection-view";

export const metadata: Metadata = { title: "Collection", description: "Luxury, niche and Arabic fragrances — Chanel, Dior, Tom Ford, Creed, Xerjoff, Byredo, MFK, Kilian, Initio, Mancera, Montale, Roja." };

export default function CollectionPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh" />}>
      <CollectionView />
    </Suspense>
  );
}
