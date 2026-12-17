import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { AuthShell } from "@/components/account/auth-shell";
import { AuthForm } from "@/components/account/auth-form";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const user = await getCurrentUser();
  if (user) redirect(next?.startsWith("/") ? next : user.role === "admin" ? "/admin" : "/account");
  return (
    <AuthShell eyebrow="Welcome back" title="Sign in" image="/images/editorial/portrait.jpg">
      <AuthForm mode="login" next={next} />
    </AuthShell>
  );
}
