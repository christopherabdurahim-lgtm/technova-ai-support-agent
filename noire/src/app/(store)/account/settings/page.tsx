import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { ProfileForms } from "@/components/account/profile-forms";

export const metadata: Metadata = { title: "Account settings", robots: { index: false } };

export default async function SettingsPage() {
  const user = await requireUser("/account/settings");
  return <ProfileForms name={user.name} phone={user.phone ?? ""} email={user.email} />;
}
