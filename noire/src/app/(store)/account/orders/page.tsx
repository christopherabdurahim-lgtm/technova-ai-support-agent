import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { getUserOrders } from "@/lib/account";
import { getSettings } from "@/lib/settings";
import { OrderList } from "@/components/account/order-list";

export const metadata: Metadata = { title: "Order history", robots: { index: false } };

export default async function OrdersPage() {
  const user = await requireUser("/account/orders");
  const [orders, settings] = await Promise.all([getUserOrders(user.id), getSettings()]);
  return (
    <section>
      <h2 className="mb-6 font-display text-3xl">Order history</h2>
      <OrderList orders={orders} locale={settings.locale} />
    </section>
  );
}
