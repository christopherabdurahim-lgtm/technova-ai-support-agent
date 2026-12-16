import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { requireRole } from "@/lib/server/auth";
import { supabaseConfigured } from "@/lib/server/db";
import { AdminShell } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireRole("manager");
  if (!user) redirect("/account/login?next=/admin");
  return <AdminShell user={user} mode={supabaseConfigured ? "Supabase" : "Local file store"}>{children}</AdminShell>;
}
