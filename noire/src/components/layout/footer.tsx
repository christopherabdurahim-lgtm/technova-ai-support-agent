"use client";
import Link from "next/link";
import { useActionState } from "react";
import { ArrowRight, Loader2 } from "lucide-react";
import type { NavData } from "./types";
import { subscribeNewsletter } from "@/actions/engagement";
import { useSettings } from "@/components/providers/settings-provider";

export function Footer({ nav }: { nav: NavData }) {
  const s = useSettings();
  const [state, action, pending] = useActionState(subscribeNewsletter, null);
  const year = new Date().getFullYear();
  return (
    <footer className="relative mt-32 overflow-hidden border-t border-line">
      <div className="pointer-events-none absolute -bottom-40 left-1/2 h-80 w-[70rem] -translate-x-1/2 rounded-full bg-primary/20 blur-[140px]" />
      <div className="container-x relative grid gap-14 py-20 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <p className="eyebrow">The inner circle</p>
          <h2 className="mt-4 font-display text-4xl leading-[1.05] md:text-5xl">Private previews, first access, <em className="text-primary">no noise.</em></h2>
          <form action={action} className="mt-8 flex max-w-md items-center gap-2 border-b border-bone/30 pb-2 focus-within:border-primary">
            <label htmlFor="newsletter-email" className="sr-only">Email address</label>
            <input id="newsletter-email" name="email" type="email" required placeholder="Your email" className="h-12 flex-1 bg-transparent outline-none placeholder:text-mist" />
            <button disabled={pending} aria-label="Subscribe" className="grid size-11 place-items-center rounded-full bg-bone text-ink transition hover:bg-primary hover:text-white disabled:opacity-50">
              {pending ? <Loader2 className="size-4 animate-spin" /> : <ArrowRight className="size-4" />}
            </button>
          </form>
          {state && <p className={`mt-3 text-sm ${state.ok ? "text-primary" : "text-red-300"}`} role="status">{state.message}</p>}
        </div>
        <div className="grid grid-cols-2 gap-10 sm:grid-cols-3 lg:col-span-7">
          <div>
            <p className="eyebrow mb-5">Shop</p>
            <ul className="space-y-3 text-sm text-bone/80">
              <li><Link href="/shop" className="link-underline">All pieces</Link></li>
              {nav.categories.slice(0, 6).map((c) => (
                <li key={c.slug}><Link href={`/shop?category=${c.slug}`} className="link-underline">{c.name}</Link></li>
              ))}
            </ul>
          </div>
          <div>
            <p className="eyebrow mb-5">Collections</p>
            <ul className="space-y-3 text-sm text-bone/80">
              {nav.collections.map((c) => (
                <li key={c.slug}><Link href={`/collections/${c.slug}`} className="link-underline">{c.name}</Link></li>
              ))}
            </ul>
            <p className="eyebrow mb-5 mt-10">Client care</p>
            <ul className="space-y-3 text-sm text-bone/80">
              <li><Link href="/account" className="link-underline">My account</Link></li>
              <li><Link href="/account/orders" className="link-underline">Order history</Link></li>
              <li><Link href="/wishlist" className="link-underline">Wishlist</Link></li>
            </ul>
          </div>
          <div>
            <p className="eyebrow mb-5">Maison</p>
            <ul className="space-y-3 text-sm text-bone/80">
              <li><Link href="/about" className="link-underline">Our story</Link></li>
              <li><Link href="/contact" className="link-underline">Contact</Link></li>
              <li><a href={`mailto:${s.email}`} className="link-underline">{s.email}</a></li>
              <li><a href={`tel:${s.phone.replace(/\s+/g, "")}`} className="link-underline">{s.phone}</a></li>
            </ul>
            <p className="eyebrow mb-5 mt-10">Follow</p>
            <ul className="space-y-3 text-sm text-bone/80">
              {s.social.instagram && <li><a href={s.social.instagram} target="_blank" rel="noopener noreferrer" className="link-underline">Instagram</a></li>}
              {s.social.tiktok && <li><a href={s.social.tiktok} target="_blank" rel="noopener noreferrer" className="link-underline">TikTok</a></li>}
              {s.social.pinterest && <li><a href={s.social.pinterest} target="_blank" rel="noopener noreferrer" className="link-underline">Pinterest</a></li>}
            </ul>
          </div>
        </div>
      </div>
      <div className="container-x relative">
        <p aria-hidden className="select-none text-center font-display text-[24vw] leading-[0.75] tracking-[0.04em] text-bone/[0.06] lg:text-[19vw]">{s.logoText}</p>
      </div>
      <div className="container-x relative flex flex-col gap-3 border-t border-line py-6 text-xs text-mist md:flex-row md:items-center md:justify-between">
        <p>© {year} {s.name}. All rights reserved.</p>
        <p>{s.address}</p>
        <p>Prices in {s.currency}{s.taxIncluded ? ", taxes included" : ""}.</p>
      </div>
    </footer>
  );
}
