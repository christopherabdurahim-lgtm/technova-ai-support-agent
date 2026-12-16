"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useI18n } from "./providers";
import { Logo, LocaleSwitch } from "./header";
import { IconChat, IconClose, IconTelegram, IconWhatsApp } from "./icons";

export function NewsletterForm({ compact = false }: { compact?: boolean }) {
  const { t } = useI18n();
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "loading" | "done" | "error">("idle");
  return state === "done" ? (
    <p className="font-display text-xl text-gold" role="status">{t.home.newsDone}</p>
  ) : (
    <form
      className={compact ? "flex border-b border-ivory/25" : "flex flex-col gap-4 sm:flex-row sm:items-end"}
      onSubmit={async (e) => {
        e.preventDefault();
        setState("loading");
        const r = await fetch("/api/newsletter", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email }) });
        setState(r.ok ? "done" : "error");
      }}
    >
      <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t.home.newsPlaceholder} className={compact ? "w-full bg-transparent py-3 text-sm outline-none placeholder:text-ivory/35" : "field flex-1"} aria-label={t.home.newsPlaceholder} />
      <button className={compact ? "label px-2 text-gold hover:text-ivory" : "btn btn-gold"} disabled={state === "loading"}>{t.home.newsCta}</button>
      {state === "error" && <p className="text-xs text-red-300">{t.common.error}</p>}
    </form>
  );
}

export function Footer() {
  const { t } = useI18n();
  const year = new Date().getFullYear();
  const col = (title: string, links: [string, string][]) => (
    <div>
      <p className="eyebrow mb-5">{title}</p>
      <ul className="space-y-3">
        {links.map(([href, label]) => (
          <li key={href}><Link href={href} className="link-underline text-sm text-ivory/65 hover:text-ivory">{label}</Link></li>
        ))}
      </ul>
    </div>
  );
  return (
    <footer className="relative border-t border-gold/10 bg-coal">
      <div className="mx-auto grid max-w-[1600px] gap-14 px-6 py-20 md:grid-cols-2 md:px-10 lg:grid-cols-[1.4fr_1fr_1fr_1fr_1.4fr]">
        <div>
          <Logo className="text-[32px]" />
          <p className="font-display mt-4 text-2xl text-ivory/60 italic">{t.footer.tagline}</p>
          <p className="mt-6 text-xs leading-relaxed text-ivory/40">{t.footer.authenticity}</p>
        </div>
        {col(t.footer.shop, [["/collection", t.nav.collection], ["/collection?collection=new", t.nav.collection + " · New"], ["/finder", t.nav.finder], ["/gift-cards", t.nav.gifts], ["/compare", t.nav.compare]])}
        {col(t.footer.service, [["/track", t.nav.track], ["/account", t.nav.account], ["/wishlist", t.nav.wishlist], ["/contact", t.nav.contact]])}
        {col(t.footer.maison, [["/#story", t.nav.story], ["/stores", t.nav.stores]])}
        <div>
          <p className="eyebrow mb-5">{t.home.newsEyebrow}</p>
          <NewsletterForm compact />
          <div className="mt-8"><LocaleSwitch className="text-xs" /></div>
        </div>
      </div>
      <div className="hairline" />
      <div className="mx-auto flex max-w-[1600px] flex-col gap-2 px-6 py-6 text-[11px] tracking-[0.15em] text-ivory/35 uppercase md:flex-row md:justify-between md:px-10">
        <span>© {year} LUXÉ. {t.footer.rights}</span>
        <span>{t.footer.delivery} · UZS · UZ / RU / EN</span>
      </div>
    </footer>
  );
}

/** Floating concierge: WhatsApp / Telegram links (configured via env) and the contact form. */
export function FloatingContact() {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const wa = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER?.replace(/\D/g, "");
  const tg = process.env.NEXT_PUBLIC_TELEGRAM_USERNAME?.replace(/^@/, "");
  return (
    <div className="fixed right-5 bottom-5 z-40 flex flex-col items-end gap-3 md:right-8 md:bottom-8">
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, y: 10, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 10, scale: 0.96 }} className="glass flex w-64 flex-col gap-1 p-3 shadow-2xl">
            {wa ? (
              <a href={`https://wa.me/${wa}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 px-3 py-2.5 text-sm hover:bg-ivory/5"><IconWhatsApp className="text-gold" /> WhatsApp</a>
            ) : (
              <span className="flex items-center gap-3 px-3 py-2.5 text-sm text-ivory/35" title="NEXT_PUBLIC_WHATSAPP_NUMBER"><IconWhatsApp /> WhatsApp — {t.checkout.unavailable}</span>
            )}
            {tg ? (
              <a href={`https://t.me/${tg}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 px-3 py-2.5 text-sm hover:bg-ivory/5"><IconTelegram className="text-gold" /> Telegram</a>
            ) : (
              <span className="flex items-center gap-3 px-3 py-2.5 text-sm text-ivory/35" title="NEXT_PUBLIC_TELEGRAM_USERNAME"><IconTelegram /> Telegram — {t.checkout.unavailable}</span>
            )}
            <Link href="/contact" onClick={() => setOpen(false)} className="flex items-center gap-3 px-3 py-2.5 text-sm hover:bg-ivory/5"><IconChat className="text-gold" /> {t.nav.contact}</Link>
          </motion.div>
        )}
      </AnimatePresence>
      <button onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-label={t.nav.contact} className="grid h-14 w-14 place-items-center rounded-full border border-gold/40 bg-ink/80 text-gold shadow-[0_10px_40px_-10px_rgba(200,168,107,.5)] backdrop-blur-md transition-transform hover:scale-105">
        {open ? <IconClose /> : <IconChat width={22} height={22} />}
      </button>
    </div>
  );
}

export function DemoBanner() {
  const { t } = useI18n();
  const [hidden, setHidden] = useState(true);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => setHidden(sessionStorage.getItem("luxe-demo-ack") === "1"), []);
  // Appear once the visitor starts scrolling so the pill never covers the hero CTAs on small screens.
  useEffect(() => {
    const on = () => { if (window.scrollY > 240) { setScrolled(true); window.removeEventListener("scroll", on); } };
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  if (hidden || !scrolled) return null;
  return (
    <div className="fixed bottom-5 left-5 z-40 flex max-w-[calc(100vw-7rem)] items-start gap-3 border border-burgundy bg-wine/95 px-4 py-3 text-[11px] leading-relaxed text-ivory/85 shadow-2xl backdrop-blur md:max-w-sm" role="note">
      <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-gold" />
      <span>{t.demo.banner}</span>
      <button onClick={() => { sessionStorage.setItem("luxe-demo-ack", "1"); setHidden(true); }} aria-label={t.common.close} className="shrink-0 text-ivory/60 hover:text-gold"><IconClose width={14} height={14} /></button>
    </div>
  );
}
