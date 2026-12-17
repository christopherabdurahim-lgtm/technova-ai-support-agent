import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { AuthShell } from "@/components/account/auth-shell";
import { AuthForm } from "@/components/account/auth-form";

export const metadata: Metadata = { title: "Create an account", robots: { index: false } };

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ next?: string; email?: string }> }) {
  const { next, email } = await searchParams;
  if (await getCurrentUser()) redirect("/account");
  return (
    <AuthShell eyebrow="Join the house" title="Create account" image="/images/editorial/violet.jpg">
      <AuthForm mode="register" next={next} email={email} />
    </AuthShell>
  );
}
