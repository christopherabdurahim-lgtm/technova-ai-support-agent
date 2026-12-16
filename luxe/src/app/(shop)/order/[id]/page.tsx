import { notFound } from "next/navigation";
import { db } from "@/lib/server/db";
import { OrderView } from "@/components/order-view";

export const metadata = { title: "Order", robots: { index: false } };

/** Order ids are unguessable 64-bit random capability tokens; the page is not indexed. */
export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^o_[a-f0-9]{16}$/.test(id)) notFound();
  const order = await db.get("orders", id);
  if (!order) notFound();
  return <OrderView order={order} fresh />;
}
