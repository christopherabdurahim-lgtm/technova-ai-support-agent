import { Checkout } from "@/components/checkout";
import { db } from "@/lib/server/db";
import { onlinePaymentAvailable } from "@/lib/server/orders";
import type { PaymentMethod } from "@/lib/types";

export const metadata = { title: "Checkout", robots: { index: false } };

export default async function CheckoutPage() {
  const methods = Object.fromEntries((["cash", "card_on_delivery", "click", "payme", "uzum"] as PaymentMethod[]).map((m) => [m, m === "uzum" ? false : onlinePaymentAvailable(m)])) as Record<PaymentMethod, boolean>;
  const stores = await db.list("stores");
  return <Checkout methods={methods} stores={stores} />;
}
