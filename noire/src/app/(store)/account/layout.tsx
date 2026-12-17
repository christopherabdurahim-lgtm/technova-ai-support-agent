import { requireUser } from "@/lib/auth";
import { AccountNav } from "@/components/account/account-nav";

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser("/account");
  return (
    <div className="container-x pt-28 md:pt-40">
      <p className="eyebrow">My account</p>
      <h1 className="display mt-3 text-5xl md:text-7xl">Bonsoir, {user.name.split(" ")[0]}.</h1>
      <div className="mt-10 grid gap-10 lg:grid-cols-[14rem_1fr]">
        <AccountNav isAdmin={user.role === "admin"} />
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}
