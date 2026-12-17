import type { Metadata } from "next";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { addresses } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { CheckoutForm } from "@/components/checkout/checkout-form";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

export default async function CheckoutPage({ searchParams }: { searchParams: Promise<{ cancelled?: string }> }) {
  const user = await getCurrentUser();
  const address = user
    ? await db.query.addresses.findFirst({ where: eq(addresses.userId, user.id), orderBy: [desc(addresses.isDefault)] })
    : null;
  const { cancelled } = await searchParams;
  return (
    <CheckoutForm
      cancelledOrder={cancelled ?? null}
      user={user ? { name: user.name, email: user.email, phone: user.phone ?? "" } : null}
      address={address ? { line1: address.line1, line2: address.line2 ?? "", city: address.city, postalCode: address.postalCode, country: address.country } : null}
    />
  );
}
