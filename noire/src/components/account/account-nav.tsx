"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { logout } from "@/actions/auth";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/account", label: "Overview" },
  { href: "/account/orders", label: "Orders" },
  { href: "/wishlist", label: "Wishlist" },
  { href: "/account/settings", label: "Settings" },
];

export function AccountNav({ isAdmin }: { isAdmin: boolean }) {
  const path = usePathname();
  return (
    <nav aria-label="Account" className="hide-scrollbar -mx-[clamp(1.1rem,4vw,3.5rem)] flex gap-2 overflow-x-auto px-[clamp(1.1rem,4vw,3.5rem)] lg:mx-0 lg:flex-col lg:gap-1 lg:overflow-visible lg:px-0">
      {ITEMS.map((i) => {
        const active = i.href === "/account" ? path === "/account" : path.startsWith(i.href);
        return (
          <Link key={i.href} href={i.href} aria-current={active ? "page" : undefined}
            className={cn("shrink-0 rounded-full px-4 py-2.5 text-sm transition lg:rounded-xl", active ? "bg-bone text-ink" : "border border-line text-smoke hover:text-bone lg:border-transparent")}>
            {i.label}
          </Link>
        );
      })}
      {isAdmin && <Link href="/admin" className="shrink-0 rounded-full border border-primary/40 px-4 py-2.5 text-sm text-primary lg:rounded-xl">Admin dashboard</Link>}
      <form action={logout} className="shrink-0 lg:mt-4">
        <button className="rounded-full px-4 py-2.5 text-sm text-smoke hover:text-bone" data-testid="logout">Sign out</button>
      </form>
    </nav>
  );
}
