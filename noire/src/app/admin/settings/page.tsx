import { getSettings } from "@/lib/settings";
import { PageHeader } from "@/components/admin/ui";
import { SettingsForm } from "@/components/admin/settings-form";

export const metadata = { title: "Store settings" };

export default async function AdminSettings() {
  const s = await getSettings();
  return (
    <>
      <PageHeader title="Store settings" description="Branding, currency, tax, shipping and payments — stored in the database, no redeploy needed." />
      <SettingsForm initial={s} stripeConfigured={Boolean(process.env.STRIPE_SECRET_KEY)} />
    </>
  );
}
