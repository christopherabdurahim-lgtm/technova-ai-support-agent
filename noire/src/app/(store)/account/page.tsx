import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getDefaultAddress, getUserOrders, getUserStats } from "@/lib/account";
import { getSettings } from "@/lib/settings";
import { formatMoney } from "@/lib/money";
import { formatDate } from "@/lib/utils";
import { OrderList } from "@/components/account/order-list";

export const metadata: Metadata = { title: "My account", robots: { index: false } };

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ welcome?: string; denied?: string }> }) {
  const user = await requireUser();
  const [orders, stats, address, settings, sp] = await Promise.all([getUserOrders(user.id, 3), getUserStats(user.id), getDefaultAddress(user.id), getSettings(), searchParams]);
  return (
    <div className="space-y-10">
      {sp.welcome && <p className="rounded-2xl border border-primary/40 bg-primary/10 px-5 py-4 text-sm">Welcome to {settings.name}. Your account is ready.</p>}
      {sp.denied && <p className="rounded-2xl border border-accent/40 bg-accent/10 px-5 py-4 text-sm text-accent">That area is reserved for store administrators.</p>}
      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { k: "Orders", v: String(stats.count) },
          { k: "Total spent", v: formatMoney(stats.spent, settings.currency, settings.locale) },
          { k: "Member since", v: formatDate(user.createdAt, settings.locale, { month: "long", year: "numeric" }) },
        ].map((s) => (
          <div key={s.k} className="rounded-2xl border border-line p-5">
            <p className="eyebrow">{s.k}</p>
            <p className="mt-3 font-display text-3xl">{s.v}</p>
          </div>
        ))}
      </div>
      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-3xl">Recent orders</h2>
          <Link href="/account/orders" className="link-underline text-sm text-smoke">View all</Link>
        </div>
        <OrderList orders={orders} locale={settings.locale} />
      </section>
      <section className="grid gap-3 md:grid-cols-2">
        <div className="rounded-2xl border border-line p-6">
          <p className="eyebrow">Profile</p>
          <p className="mt-4">{user.name}</p>
          <p className="text-sm text-smoke">{user.email}</p>
          {user.phone && <p className="text-sm text-smoke">{user.phone}</p>}
          <Link href="/account/settings" className="link-underline mt-4 inline-block text-sm">Edit profile</Link>
        </div>
        <div className="rounded-2xl border border-line p-6">
          <p className="eyebrow">Default address</p>
          {address ? (
            <div className="mt-4 text-sm">
              <p>{address.line1}{address.line2 ? `, ${address.line2}` : ""}</p>
              <p className="text-smoke">{address.postalCode} {address.city}, {address.country}</p>
            </div>
          ) : (
            <p className="mt-4 text-sm text-smoke">Saved automatically the next time you check out.</p>
          )}
        </div>
      </section>
    </div>
  );
}
