import { StoresView } from "@/components/pages";
import { db } from "@/lib/server/db";
export const metadata = { title: "Boutiques" };
export default async function Page() { return <StoresView stores={await db.list("stores")} />; }
