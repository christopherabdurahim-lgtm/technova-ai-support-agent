import { Suspense } from "react";
import { TrackView } from "@/components/pages";
export const metadata = { title: "Track order" };
export default function Page() { return <Suspense><TrackView /></Suspense>; }
