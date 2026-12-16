import { Suspense } from "react";
import { AuthView } from "@/components/pages";
import { adminCredentials, DEV_ADMIN } from "@/lib/server/auth";
import { supabaseConfigured } from "@/lib/server/db";
export const metadata = { title: "Sign in", robots: { index: false } };
export default function Page() {
  const showDev = !supabaseConfigured && process.env.NODE_ENV !== "production" && adminCredentials() === DEV_ADMIN;
  return <Suspense><AuthView devAdmin={showDev ? DEV_ADMIN : null} /></Suspense>;
}
