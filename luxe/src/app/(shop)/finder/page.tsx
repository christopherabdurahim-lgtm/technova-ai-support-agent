import type { Metadata } from "next";
import { Finder } from "@/components/finder";
export const metadata: Metadata = { title: "Scent Finder" };
export default function FinderPage() {
  return <Finder />;
}
