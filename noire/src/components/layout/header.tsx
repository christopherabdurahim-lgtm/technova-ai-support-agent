"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Heart, Menu, Search, ShoppingBag, User } from "lucide-react";
import { Logo } from "./logo";
import type { AccountInfo, NavData } from "./types";
import { useUI } from "@/stores/ui";
import { cartCount, useCart } from "@/stores/cart";
import { useWishlist } from "@/stores/wishlist";
import { useSettings } from "@/components/providers/settings-provider";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/shop", label: "Shop", mega: "shop" as const },
  { href: "/collections", label: "Collections", mega: "collections" as const },
  { href: "/shop?sort=newest", label: "New In" },
  { href: "/about", label: "Maison" },
  { href: "/contact", label: "Contact" },
];

export function Header({ nav, account }: { nav: NavData; account: AccountInfo }) {
  const pathname = usePathname();
  const settings = useSettings();
  const { setCartOpen, setSearchOpen, setMenuOpen } = useUI();
  const lines = useCart((s) => s.lines);
  const hydrated = useCart((s) => s.hydrated);
  const wishCount = useWishlist((s) => s.ids.length);
  const count = hydrated ? cartCount(lines) : 0;
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [mega, setMega] = useState<null | "shop" | "collections">(null);
  const lastY = useRef(0);
  const overHero = pathname === "/" && !scrolled;

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 40);
      setHidden(y > 300 && y > lastY.current + 4);
      if (y < lastY.current - 4) setHidden(false);
      lastY.current = y;
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => setMega(null), [pathname]);
  // ⌘K / Ctrl-K opens search from anywhere.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setSearchOpen(true); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setSearchOpen]);

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]",
        hidden && !mega && "-translate-y-full",
      )}
      onMouseLeave={() => setMega(null)}
    >
      {settings.announcement && (
        <div className={cn("overflow-hidden border-b border-line bg-ink/80 text-center transition-[height] duration-500", scrolled ? "h-0" : "h-8")}>
          <p className="eyebrow h-8 truncate px-4 !text-[0.6rem] !leading-8 !tracking-[0.22em] text-bone/70">{settings.announcement}</p>
        </div>
      )}
      <div className={cn("relative transition-colors duration-500", overHero && !mega ? "bg-transparent" : "glass-strong !border-x-0 !border-t-0")}>
        <div className="container-x flex h-16 items-center justify-between gap-6 md:h-[4.5rem]">
          <div className="flex flex-1 items-center gap-2 lg:hidden">
            <button onClick={() => setMenuOpen(true)} aria-label="Open menu" className="-ml-2 grid size-11 place-items-center">
              <Menu className="size-5" strokeWidth={1.4} />
            </button>
            <button onClick={() => setSearchOpen(true)} aria-label="Search" className="grid size-11 place-items-center md:hidden">
              <Search className="size-[1.15rem]" strokeWidth={1.4} />
            </button>
          </div>
          <nav aria-label="Primary" className="hidden flex-1 items-center gap-8 lg:flex">
            {LINKS.map((l) => {
              const active = l.href.includes("?") ? false : l.href === "/shop" ? pathname.startsWith("/shop") || pathname.startsWith("/product") : pathname.startsWith(l.href);
              return (
                <Link
                  key={l.label}
                  href={l.href}
                  onMouseEnter={() => setMega(l.mega ?? null)}
                  onFocus={() => setMega(l.mega ?? null)}
                  aria-current={active ? "page" : undefined}
                  className="link-underline py-1 text-[0.72rem] font-medium uppercase tracking-[0.2em] text-bone/85 hover:text-bone"
                >
                  {l.label}
                </Link>
              );
            })}
          </nav>
          <Logo className="shrink-0" />
          <div className="flex flex-1 items-center justify-end gap-0.5 md:gap-1.5">
            <button onClick={() => setSearchOpen(true)} aria-label="Search products" className="hidden size-11 place-items-center rounded-full transition hover:bg-bone/5 md:grid">
              <Search className="size-[1.15rem]" strokeWidth={1.4} />
            </button>
            <Link href={account ? (account.isAdmin ? "/admin" : "/account") : "/login"} aria-label={account ? "Your account" : "Sign in"} className="hidden size-11 place-items-center rounded-full transition hover:bg-bone/5 sm:grid">
              <User className="size-[1.15rem]" strokeWidth={1.4} />
            </Link>
            <Link href="/wishlist" aria-label={`Wishlist (${wishCount})`} className="relative grid size-11 place-items-center rounded-full transition hover:bg-bone/5">
              <Heart className="size-[1.15rem]" strokeWidth={1.4} />
              {wishCount > 0 && <span className="absolute right-2 top-2 size-1.5 rounded-full bg-accent" />}
            </Link>
            <button onClick={() => setCartOpen(true)} aria-label={`Open bag, ${count} ${count === 1 ? "item" : "items"}`} className="relative grid size-11 place-items-center rounded-full transition hover:bg-bone/5" data-testid="cart-button">
              <ShoppingBag className="size-[1.15rem]" strokeWidth={1.4} />
              <AnimatePresence>
                {count > 0 && (
                  <motion.span
                    key={count}
                    initial={{ scale: 0.4, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.4, opacity: 0 }}
                    transition={{ type: "spring", stiffness: 500, damping: 20 }}
                    className="absolute right-0.5 top-0.5 grid h-[1.1rem] min-w-[1.1rem] place-items-center rounded-full bg-primary px-1 font-mono text-[0.6rem] font-medium text-white"
                    data-testid="cart-count"
                  >
                    {count}
                  </motion.span>
                )}
              </AnimatePresence>
            </button>
          </div>
        </div>

        <AnimatePresence>
          {mega && (
            <motion.div
              key="mega"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              className="hidden overflow-hidden border-t border-line lg:block"
            >
              <div className="container-x grid grid-cols-12 gap-8 py-10">
                {mega === "shop" ? (
                  <>
                    <div className="col-span-3 space-y-1">
                      <p className="eyebrow mb-4">Categories</p>
                      <Link href="/shop" className="block py-1 font-display text-2xl hover:text-primary">All pieces</Link>
                      {nav.categories.map((c) => (
                        <Link key={c.slug} href={`/shop?category=${c.slug}`} className="block py-1 font-display text-2xl text-bone/80 transition hover:translate-x-1 hover:text-bone">
                          {c.name}
                        </Link>
                      ))}
                    </div>
                    <div className="col-span-9 grid grid-cols-3 gap-5">
                      {nav.categories.slice(0, 3).map((c) => (
                        <Link key={c.slug} href={`/shop?category=${c.slug}`} className="group relative aspect-[4/5] overflow-hidden rounded-2xl" data-cursor="view">
                          {c.image && <Image src={c.image} alt="" fill sizes="22vw" className="object-cover transition duration-[1.4s] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105" />}
                          <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-transparent" />
                          <span className="absolute bottom-5 left-5 font-display text-3xl">{c.name}</span>
                        </Link>
                      ))}
                    </div>
                  </>
                ) : (
                  <div className="col-span-12 grid grid-cols-4 gap-5">
                    {nav.collections.map((c) => (
                      <Link key={c.slug} href={`/collections/${c.slug}`} className="group relative aspect-[3/4] overflow-hidden rounded-2xl" data-cursor="view">
                        {c.image && <Image src={c.image} alt="" fill sizes="22vw" className="object-cover transition duration-[1.4s] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105" />}
                        <div className="absolute inset-0 bg-gradient-to-t from-ink/90 via-ink/10" />
                        <div className="absolute inset-x-5 bottom-5">
                          <p className="eyebrow !text-bone/70">{c.tagline}</p>
                          <p className="mt-1 font-display text-3xl">{c.name}</p>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
}
