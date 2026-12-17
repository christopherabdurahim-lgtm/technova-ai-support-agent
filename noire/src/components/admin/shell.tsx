"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { BarChart3, Boxes, ExternalLink, FolderTree, LayoutDashboard, LogOut, Mail, Menu, Package, Settings, ShoppingCart, Users, X } from "lucide-react";
import { logout } from "@/actions/auth";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/admin/orders", label: "Orders", icon: ShoppingCart },
  { href: "/admin/products", label: "Products", icon: Package },
  { href: "/admin/inventory", label: "Inventory", icon: Boxes },
  { href: "/admin/catalog", label: "Categories & collections", icon: FolderTree },
  { href: "/admin/customers", label: "Customers", icon: Users },
  { href: "/admin/messages", label: "Messages & reviews", icon: Mail },
  { href: "/admin/settings", label: "Store settings", icon: Settings },
];

export function AdminShell({ children, user, storeName }: { children: React.ReactNode; user: { name: string; email: string }; storeName: string }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);
  const nav = (
    <nav className="flex flex-1 flex-col gap-1 p-3" aria-label="Admin">
      {NAV.map((n) => {
        const active = n.href === "/admin" ? path === "/admin" : path.startsWith(n.href);
        return (
          <Link key={n.href} href={n.href} aria-current={active ? "page" : undefined}
            className={cn("flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition", active ? "bg-primary/15 text-bone" : "text-smoke hover:bg-bone/5 hover:text-bone")}>
            <n.icon className={cn("size-4", active && "text-primary")} strokeWidth={1.6} />
            {n.label}
          </Link>
        );
      })}
      <div className="mt-auto space-y-1 border-t border-line pt-3">
        <Link href="/" target="_blank" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-smoke hover:bg-bone/5 hover:text-bone"><ExternalLink className="size-4" strokeWidth={1.6} />View store</Link>
        <form action={logout}><button className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-smoke hover:bg-bone/5 hover:text-bone"><LogOut className="size-4" strokeWidth={1.6} />Sign out</button></form>
      </div>
    </nav>
  );
  return (
    <div className="min-h-[100svh] bg-ink lg:grid lg:grid-cols-[16rem_1fr]">
      <aside className="sticky top-0 hidden h-[100svh] flex-col border-r border-line bg-panel lg:flex">
        <div className="flex h-16 items-center justify-between border-b border-line px-5">
          <Link href="/admin" className="font-display text-xl tracking-[0.18em]">{storeName}</Link>
          <span className="rounded-full bg-primary/20 px-2 py-0.5 font-mono text-[0.55rem] uppercase tracking-[0.15em] text-primary">Admin</span>
        </div>
        {nav}
        <div className="border-t border-line p-4 text-xs">
          <p className="truncate">{user.name}</p>
          <p className="truncate text-mist">{user.email}</p>
        </div>
      </aside>
      <header className="sticky top-0 z-40 flex h-14 items-center justify-between border-b border-line bg-ink/90 px-4 backdrop-blur lg:hidden">
        <button onClick={() => setOpen(true)} aria-label="Open admin menu" className="grid size-10 place-items-center"><Menu className="size-5" /></button>
        <span className="font-display text-lg tracking-[0.18em]">{storeName} <span className="font-mono text-[0.55rem] tracking-[0.15em] text-primary">ADMIN</span></span>
        <span className="size-10" />
      </header>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true">
          <button className="absolute inset-0 bg-ink/70" onClick={() => setOpen(false)} aria-label="Close menu" />
          <aside className="absolute inset-y-0 left-0 flex w-72 flex-col border-r border-line bg-panel">
            <div className="flex h-14 items-center justify-between border-b border-line px-4">
              <span className="font-display text-lg tracking-[0.18em]">{storeName}</span>
              <button onClick={() => setOpen(false)} aria-label="Close" className="grid size-10 place-items-center"><X className="size-5" /></button>
            </div>
            {nav}
          </aside>
        </div>
      )}
      <main className="min-w-0 px-4 py-6 md:px-8 md:py-8">{children}</main>
    </div>
  );
}
