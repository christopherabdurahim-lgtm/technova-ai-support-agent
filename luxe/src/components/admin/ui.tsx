"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { cn, formatUZS } from "@/lib/format";
import type { SessionUser } from "@/lib/types";

export async function api<T = unknown>(path: string, init?: RequestInit & { json?: unknown }): Promise<T> {
  const r = await fetch(`/api/admin/${path}`, { ...init, headers: { "content-type": "application/json", ...(init?.headers ?? {}) }, body: init?.json !== undefined ? JSON.stringify(init.json) : init?.body });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error ?? `HTTP ${r.status}`);
  return d as T;
}

export function useCollection<T>(name: string) {
  const [items, setItems] = useState<T[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const reload = useCallback(() => {
    api<T[]>(name).then(setItems).catch((e) => setError(e.message));
  }, [name]);
  useEffect(reload, [reload]);
  return { items, error, reload, setItems };
}

const NAV: [string, string, "manager" | "admin"][] = [
  ["/admin", "Dashboard", "manager"],
  ["/admin/orders", "Orders", "manager"],
  ["/admin/products", "Products", "manager"],
  ["/admin/inventory", "Inventory & prices", "manager"],
  ["/admin/brands", "Brands", "manager"],
  ["/admin/categories", "Categories", "manager"],
  ["/admin/campaigns", "Campaigns", "manager"],
  ["/admin/inquiries", "Inquiries", "manager"],
  ["/admin/reviews", "Reviews", "manager"],
  ["/admin/stores", "Boutiques", "manager"],
  ["/admin/subscribers", "Subscribers", "manager"],
];

export function AdminShell({ user, children, mode }: { user: SessionUser; children: ReactNode; mode: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  return (
    <div className="min-h-dvh bg-[#0d0c0b] text-ivory lg:grid lg:grid-cols-[250px_1fr]">
      <aside className={cn("fixed inset-y-0 left-0 z-40 w-[250px] border-r border-ivory/10 bg-coal p-6 transition-transform lg:sticky lg:top-0 lg:h-dvh lg:translate-x-0", open ? "translate-x-0" : "-translate-x-full")}>
        <Link href="/" className="font-display text-2xl tracking-[0.4em]">LUX<span className="text-gold">É</span></Link>
        <p className="mt-1 text-[10px] tracking-[0.25em] text-ivory/40 uppercase">Admin · {mode}</p>
        <nav className="mt-10 flex flex-col gap-1">
          {NAV.map(([href, label]) => (
            <Link key={href} href={href} onClick={() => setOpen(false)} className={cn("rounded px-3 py-2 text-sm transition-colors", pathname === href ? "bg-gold/10 text-gold" : "text-ivory/65 hover:bg-ivory/5 hover:text-ivory")}>{label}</Link>
          ))}
        </nav>
        <div className="absolute right-6 bottom-6 left-6 border-t border-ivory/10 pt-4 text-xs text-ivory/50">
          <p className="truncate">{user.email}</p>
          <p className="mt-1 text-[10px] tracking-[0.2em] text-gold uppercase">{user.role}</p>
          <button className="mt-3 text-ivory/60 hover:text-gold" onClick={async () => { await fetch("/api/auth/logout", { method: "POST" }); router.push("/account/login"); }}>Sign out</button>
        </div>
      </aside>
      <div className="min-w-0">
        <header className="flex items-center justify-between border-b border-ivory/10 px-6 py-4 lg:hidden">
          <button onClick={() => setOpen(!open)} className="text-sm text-gold">☰ Menu</button>
          <span className="font-display text-xl tracking-[0.4em]">LUXÉ</span>
        </header>
        <main className="px-5 py-8 md:px-10 md:py-10">{children}</main>
      </div>
    </div>
  );
}

export function PageTitle({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <h1 className="font-display text-4xl md:text-5xl">{title}</h1>
      <div className="flex flex-wrap gap-3">{children}</div>
    </div>
  );
}

export function Btn({ children, variant = "gold", className = "", ...p }: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "gold" | "ghost" | "danger" }) {
  return (
    <button {...p} className={cn("inline-flex h-9 items-center gap-2 rounded px-4 text-xs tracking-[0.12em] uppercase transition-colors disabled:opacity-40", variant === "gold" && "bg-gold text-ink hover:bg-gold-light", variant === "ghost" && "border border-ivory/20 hover:border-ivory/60", variant === "danger" && "border border-red-400/40 text-red-300 hover:bg-red-400/10", className)}>
      {children}
    </button>
  );
}

export function Field({ label, children, className = "" }: { label: string; children: ReactNode; className?: string }) {
  return (
    <label className={cn("block", className)}>
      <span className="mb-1.5 block text-[10px] tracking-[0.18em] text-ivory/50 uppercase">{label}</span>
      {children}
    </label>
  );
}

export function Table({ head, children }: { head: ReactNode[]; children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded border border-ivory/10">
      <table className="w-full min-w-[720px] text-left text-sm">
        <thead className="bg-ivory/[0.03] text-[10px] tracking-[0.16em] text-ivory/50 uppercase">
          <tr>{head.map((h, i) => <th key={i} className="px-4 py-3 font-normal">{h}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-ivory/[0.07]">{children}</tbody>
      </table>
    </div>
  );
}

export function Drawer({ open, onClose, title, children }: { open: boolean; onClose(): void; title: string; children: ReactNode }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60" onClick={onClose}>
      <div className="h-full w-full max-w-2xl overflow-y-auto border-l border-ivory/10 bg-coal p-6 md:p-8" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={title}>
        <div className="mb-6 flex items-center justify-between"><h2 className="font-display text-3xl">{title}</h2><button onClick={onClose} className="text-ivory/50 hover:text-gold">✕</button></div>
        {children}
      </div>
    </div>
  );
}

export function Notice({ msg, kind = "error" }: { msg: string | null; kind?: "error" | "ok" }) {
  if (!msg) return null;
  return <p className={cn("my-3 rounded border px-3 py-2 text-sm", kind === "error" ? "border-red-400/30 text-red-300" : "border-gold/30 text-gold")}>{msg}</p>;
}

export const uzs = (n: number) => formatUZS(n, "en");
export const inputCls = "field-box";
