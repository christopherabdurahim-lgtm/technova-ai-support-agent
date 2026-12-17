"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { Logo } from "./logo";
import type { AccountInfo, NavData } from "./types";
import { useUI } from "@/stores/ui";
import { useSettings } from "@/components/providers/settings-provider";
import { useEscape, useLockScroll } from "@/hooks/use-lock-scroll";

export function MobileMenu({ nav, account }: { nav: NavData; account: AccountInfo }) {
  const open = useUI((s) => s.menuOpen);
  const setOpen = useUI((s) => s.setMenuOpen);
  const settings = useSettings();
  const pathname = usePathname();
  const close = useCallback(() => setOpen(false), [setOpen]);
  useLockScroll(open);
  useEscape(close, open);
  useEffect(() => close(), [pathname, close]);

  const primary = [
    { href: "/shop", label: "Shop all" },
    { href: "/collections", label: "Collections" },
    { href: "/shop?sort=newest", label: "New in" },
    { href: "/wishlist", label: "Wishlist" },
    { href: "/about", label: "Maison" },
    { href: "/contact", label: "Contact" },
  ];

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[75] flex flex-col bg-ink lg:hidden"
          initial={{ clipPath: "inset(0 0 100% 0)" }}
          animate={{ clipPath: "inset(0 0 0% 0)" }}
          exit={{ clipPath: "inset(0 0 100% 0)" }}
          transition={{ duration: 0.8, ease: [0.76, 0, 0.24, 1] }}
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
        >
          <div className="pointer-events-none absolute -right-32 top-1/3 size-96 rounded-full bg-primary/25 blur-[120px]" />
          <div className="container-x flex h-16 items-center justify-between">
            <span onClick={close}><Logo /></span>
            <button onClick={close} aria-label="Close menu" className="-mr-2 grid size-11 place-items-center"><X className="size-5" /></button>
          </div>
          <nav className="container-x flex-1 overflow-y-auto pb-8 pt-6" aria-label="Mobile">
            <ul>
              {primary.map((l, i) => (
                <motion.li key={l.href} initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.25 + i * 0.05, duration: 0.7, ease: [0.16, 1, 0.3, 1] }}>
                  <Link href={l.href} onClick={close} className="flex items-baseline justify-between border-b border-line py-4 font-display text-[2.6rem] leading-none">
                    {l.label}
                    <span className="font-mono text-xs text-mist">0{i + 1}</span>
                  </Link>
                </motion.li>
              ))}
            </ul>
            <p className="eyebrow mt-10">Categories</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {nav.categories.map((c) => (
                <Link key={c.slug} href={`/shop?category=${c.slug}`} onClick={close} className="chip">{c.name}</Link>
              ))}
            </div>
          </nav>
          <div className="container-x flex items-center justify-between border-t border-line py-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-sm">
            <Link href={account ? (account.isAdmin ? "/admin" : "/account") : "/login"} onClick={close} className="link-underline">
              {account ? `Hi, ${account.name.split(" ")[0]}` : "Sign in / Register"}
            </Link>
            <a href={`mailto:${settings.email}`} className="text-smoke">{settings.email}</a>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
