import { redirect } from "next/navigation";
import { AccountView } from "@/components/pages";
import { getSession } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
export const metadata = { title: "Account", robots: { index: false } };
export default async function Page() {
  const s = await getSession();
  if (!s) redirect("/account/login?next=/account");
  const orders = (await db.list("orders")).filter((o) => o.userId === s.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return <AccountView orders={orders} />;
}
