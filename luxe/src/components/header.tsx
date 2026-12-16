"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useI18n, useSession } from "./providers";
import { useHydrated, useShop } from "@/store/shop";
import { IconBag, IconClose, IconHeart, IconMenu, IconSearch, IconUser } from "./icons";
import { useScrollLock } from "./smooth-scroll";
import { cn } from "@/lib/format";
import type { Locale } from "@/lib/types";

export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={cn("font-display text-[26px] leading-none tracking-[0.42em] text-ivory", className)}>
      LUX<span className="text-gold">É</span>
    </span>
  );
}

export function LocaleSwitch({ className = "" }: { className?: string }) {
  const { locale, setLocale, t } = useI18n();
  return (
    <div className={cn("flex items-center gap-1 text-[10px] tracking-[0.2em]", className)} role="group" aria-label={t.common.language}>
      {(["uz", "ru", "en"] as Locale[]).map((l, i) => (
        <span key={l} className="flex items-center gap-1">
          {i > 0 && <span className="text-ivory/20">/</span>}
          <button onClick={() => setLocale(l)} aria-pressed={locale === l} className={cn("uppercase transition-colors hover:text-gold", locale === l ? "text-gold" : "text-ivory/55")}>
            {l}
          </button>
        </span>
      ))}
    </div>
  );
}

export function Header() {
  const { t } = useI18n();
  const session = useSession();
  const pathname = usePathname();
  const hydrated = useHydrated();
  const cartCount = useShop((s) => s.cart.reduce((n, l) => n + l.qty, 0));
  const wishCount = useShop((s) => s.wishlist.length);
  const setCartOpen = useShop((s) => s.setCartOpen);
  const setSearchOpen = useShop((s) => s.setSearchOpen);
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [menu, setMenu] = useState(false);
  useScrollLock(menu);

  useEffect(() => {
    let last = window.scrollY;
    const on = () => {
      const y = window.scrollY;
      setScrolled(y > 40);
      setHidden(y > 300 && y > last + 4);
      if (y < last - 4) setHidden(false);
      last = y;
    };
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  useEffect(() => setMenu(false), [pathname]);

  const links = [
    { href: "/collection", label: t.nav.collection },
    { href: "/collection?gender=women", label: t.nav.women },
    { href: "/collection?gender=men", label: t.nav.men },
    { href: "/collection?segment=niche", label: t.nav.niche },
    { href: "/finder", label: t.nav.finder },
    { href: "/stores", label: t.nav.stores },
  ];

  return (
    <>
      <header
        className={cn(
          "fixed inset-x-0 top-0 z-50 transition-all duration-700 ease-[var(--ease-luxe)]",
          scrolled ? "bg-ink/75 py-3 backdrop-blur-xl" : "py-6",
          hidden && !menu ? "-translate-y-full" : "translate-y-0",
        )}
      >
        <div className="mx-auto flex max-w-[1600px] items-center justify-between px-5 md:px-10">
          <div className="flex flex-1 items-center gap-8">
            <button className="lg:hidden" onClick={() => setMenu(true)} aria-label={t.common.menu}>
              <IconMenu width={24} height={24} />
            </button>
            <nav className="hidden items-center gap-7 lg:flex" aria-label="Primary">
              {links.slice(0, 4).map((l) => (
                <Link key={l.href} href={l.href} className="label link-underline text-ivory/80 hover:text-ivory">
                  {l.label}
                </Link>
              ))}
            </nav>
          </div>
          <Link href="/" aria-label="LUXÉ home" className="shrink-0">
            <Logo />
          </Link>
          <div className="flex flex-1 items-center justify-end gap-5 md:gap-6">
            <nav className="hidden items-center gap-7 xl:flex">
              {links.slice(4).map((l) => (
                <Link key={l.href} href={l.href} className="label link-underline text-ivory/80 hover:text-ivory">
                  {l.label}
                </Link>
              ))}
            </nav>
            <LocaleSwitch className="hidden md:flex" />
            <button onClick={() => setSearchOpen(true)} aria-label={t.nav.search} className="hover:text-gold">
              <IconSearch />
            </button>
            <Link href={session ? "/account" : "/account/login"} aria-label={t.nav.account} className="hidden hover:text-gold sm:block">
              <IconUser />
            </Link>
            <Link href="/wishlist" aria-label={t.nav.wishlist} className="relative hidden hover:text-gold sm:block">
              <IconHeart />
              {hydrated && wishCount > 0 && <Badge n={wishCount} />}
            </Link>
            <button onClick={() => setCartOpen(true)} aria-label={t.nav.cart} className="relative hover:text-gold" data-testid="open-cart">
              <IconBag />
              {hydrated && cartCount > 0 && <Badge n={cartCount} />}
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {menu && (
          <motion.div
            className="fixed inset-0 z-[60] flex flex-col bg-ink"
            initial={{ clipPath: "inset(0 0 100% 0)" }}
            animate={{ clipPath: "inset(0 0 0% 0)" }}
            exit={{ clipPath: "inset(0 0 100% 0)" }}
            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="flex items-center justify-between px-5 py-6">
              <Logo />
              <button onClick={() => setMenu(false)} aria-label={t.common.close}>
                <IconClose width={26} height={26} />
              </button>
            </div>
            <nav className="flex flex-1 flex-col justify-center gap-2 px-8">
              {[...links, { href: "/gift-cards", label: t.nav.gifts }, { href: "/wishlist", label: t.nav.wishlist }, { href: session ? "/account" : "/account/login", label: t.nav.account }, { href: "/track", label: t.nav.track }].map((l, i) => (
                <motion.div key={l.href} initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 + i * 0.05, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}>
                  <Link href={l.href} className="font-display block py-1 text-4xl text-ivory/90 hover:text-gold">
                    {l.label}
                  </Link>
                </motion.div>
              ))}
            </nav>
            <div className="border-t border-ivory/10 px-8 py-6">
              <LocaleSwitch className="text-sm" />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

function Badge({ n }: { n: number }) {
  return <span className="absolute -top-1.5 -right-2 grid h-4 min-w-4 place-items-center rounded-full bg-gold px-1 text-[9px] font-medium text-ink">{n}</span>;
}
