import Link from "next/link";
import { notFound } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { ArrowLeft } from "lucide-react";
import { db } from "@/db";
import { addresses, orders, products, users, wishlistItems } from "@/db/schema";
import { getSettings } from "@/lib/settings";
import { formatMoney } from "@/lib/money";
import { formatDate } from "@/lib/utils";
import { Card, Empty, Stat } from "@/components/admin/ui";
import { StatusBadge } from "@/components/orders/order-summary";

export const metadata = { title: "Customer" };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function AdminCustomer({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const [user, list, addr, wish, s] = await Promise.all([
    db.query.users.findFirst({ where: eq(users.id, id), columns: { passwordHash: false, sessionVersion: false } }),
    db.select().from(orders).where(eq(orders.userId, id)).orderBy(desc(orders.createdAt)),
    db.select().from(addresses).where(eq(addresses.userId, id)),
    db.select({ productId: products.id, name: products.name, slug: products.slug }).from(wishlistItems).innerJoin(products, eq(products.id, wishlistItems.productId)).where(eq(wishlistItems.userId, id)),
    getSettings(),
  ]);
  if (!user) notFound();
  const m = (n: number) => formatMoney(n, s.currency, s.locale);
  const valid = list.filter((o) => o.status !== "cancelled");
  const spent = valid.reduce((a, o) => a + o.total, 0);
  return (
    <>
      <Link href="/admin/customers" className="inline-flex items-center gap-2 text-sm text-smoke hover:text-bone"><ArrowLeft className="size-4" /> Customers</Link>
      <div className="mb-8 mt-2">
        <h1 className="font-display text-4xl md:text-5xl">{user.name}</h1>
        <p className="mt-2 text-sm text-smoke"><a href={`mailto:${user.email}`} className="hover:text-bone">{user.email}</a>{user.phone ? ` · ${user.phone}` : ""} · {user.role === "admin" ? "Administrator" : "Customer"} since {formatDate(user.createdAt, s.locale)}</p>
      </div>
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Stat label="Lifetime spend" value={m(spent)} hint="Excludes cancelled orders" />
        <Stat label="Orders" value={String(list.length)} />
        <Stat label="Average order" value={m(valid.length ? Math.round(spent / valid.length) : 0)} />
        <Stat label="Wishlist" value={String(wish.length)} hint="saved pieces" />
      </div>
      <div className="mt-3 grid gap-3 xl:grid-cols-3">
        <Card title="Orders" className="xl:col-span-2">
          {list.length === 0 ? <Empty>No orders yet.</Empty> : (
            <div className="-mx-5 overflow-x-auto">
              <table className="table">
                <thead><tr><th>Order</th><th>Date</th><th>Payment</th><th>Status</th><th className="text-right">Total</th></tr></thead>
                <tbody>
                  {list.map((o) => (
                    <tr key={o.id}>
                      <td><Link href={`/admin/orders/${o.id}`} className="font-mono text-xs hover:text-primary">{o.number}</Link></td>
                      <td className="text-smoke">{formatDate(o.createdAt, s.locale)}</td>
                      <td><StatusBadge status={o.paymentStatus} kind="payment" /></td>
                      <td><StatusBadge status={o.status} /></td>
                      <td className="text-right font-mono">{formatMoney(o.total, o.currency, s.locale)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
        <div className="space-y-3">
          <Card title="Saved address">
            {addr.length === 0 ? <p className="text-sm text-smoke">None saved.</p> : addr.map((a) => (
              <p key={a.id} className="text-sm text-smoke">{a.line1}{a.line2 ? `, ${a.line2}` : ""}<br />{a.postalCode} {a.city}, {a.country}</p>
            ))}
          </Card>
          <Card title="Wishlist">
            {wish.length === 0 ? <p className="text-sm text-smoke">Empty.</p> : (
              <ul className="space-y-1 text-sm">{wish.map((w) => <li key={w.productId}><Link href={`/product/${w.slug}`} className="hover:text-primary">{w.name}</Link></li>)}</ul>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
