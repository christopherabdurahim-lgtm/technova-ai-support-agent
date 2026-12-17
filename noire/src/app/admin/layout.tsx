import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { getSettings, toPublicSettings } from "@/lib/settings";
import { SettingsProvider } from "@/components/providers/settings-provider";
import { AdminShell } from "@/components/admin/shell";

export const metadata: Metadata = { title: { default: "Admin", template: "%s · Admin" }, robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const [user, settings] = await Promise.all([requireAdmin(), getSettings()]);
  return (
    <SettingsProvider value={toPublicSettings(settings)}>
      <AdminShell user={{ name: user.name, email: user.email }} storeName={settings.name}>{children}</AdminShell>
    </SettingsProvider>
  );
}
