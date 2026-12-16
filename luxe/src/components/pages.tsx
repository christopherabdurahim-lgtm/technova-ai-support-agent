"use client";
import Link from "next/link";
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import { useI18n, useSession, useToast } from "./providers";
import { useShop } from "@/store/shop";
import { OrderView } from "./order-view";
import { SplitText } from "./motion";
import { IconClock, IconPhone, IconPin } from "./icons";
import { cn, formatUZS, maskUzPhone, normalizeUzPhone } from "@/lib/format";
import { GIFT_CARD_AMOUNTS } from "@/lib/regions";
import type { Order, StoreBranch } from "@/lib/types";

// ───────────────────────────── Track ─────────────────────────────
export function TrackView() {
  const { t } = useI18n();
  const sp = useSearchParams();
  const [number, setNumber] = useState(sp.get("number") ?? "");
  const [phone, setPhone] = useState("+998 ");
  const [order, setOrder] = useState<Order | null>(null);
  const [err, setErr] = useState(false);
  if (order) return <OrderView order={order} />;
  return (
    <div className="mx-auto max-w-xl px-6 pt-40 pb-32 md:pt-48">
      <SplitText as="h1" text={t.track.title} immediate className="font-display text-[clamp(2.8rem,7vw,5rem)] leading-none" />
      <p className="mt-6 text-ivory/60">{t.track.text}</p>
      <form
        className="mt-12 space-y-8"
        onSubmit={async (e) => {
          e.preventDefault();
          setErr(false);
          const r = await fetch("/api/orders/track", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ number, phone }) });
          if (r.ok) setOrder(await r.json());
          else setErr(true);
        }}
      >
        <label className="block"><span className="label text-ivory/50">{t.track.number}</span><input required value={number} onChange={(e) => setNumber(e.target.value.toUpperCase())} placeholder="LX-261216-12345" className="field" data-testid="track-number" /></label>
        <label className="block"><span className="label text-ivory/50">{t.track.phone}</span><input required value={phone} onChange={(e) => setPhone(maskUzPhone(e.target.value))} inputMode="tel" className="field" data-testid="track-phone" /></label>
        <button className="btn btn-gold w-full">{t.track.find}</button>
        {err && <p className="text-sm text-red-300" role="alert">{t.track.notFound}</p>}
      </form>
    </div>
  );
}

// ───────────────────────────── Stores ─────────────────────────────
export function StoresView({ stores }: { stores: StoreBranch[] }) {
  const { t, tx } = useI18n();
  const [sel, setSel] = useState(stores[0]?.id);
  const store = stores.find((s) => s.id === sel) ?? stores[0];
  const svc: Record<string, string> = { consultation: t.stores.consultation, giftwrap: t.stores.giftwrap, engraving: t.stores.engraving, pickup: t.stores.pickup };
  return (
    <div className="mx-auto max-w-[1600px] px-6 pt-36 pb-28 md:px-10 md:pt-44">
      <SplitText as="h1" text={t.stores.title} immediate className="font-display text-[clamp(3rem,8vw,7rem)] leading-none" />
      <p className="mt-6 max-w-xl text-ivory/60">{t.stores.text}</p>
      {stores.some((s) => s.isDemo) && <p className="mt-6 inline-block border border-burgundy bg-wine/60 px-4 py-2 text-xs text-ivory/75">{t.stores.demoNote}</p>}
      <div className="mt-14 grid gap-6 lg:grid-cols-[420px_1fr]">
        <ul className="space-y-3">
          {stores.map((s) => (
            <li key={s.id}>
              <button onClick={() => setSel(s.id)} aria-pressed={sel === s.id} className={cn("w-full border p-6 text-left transition-colors", sel === s.id ? "border-gold bg-gold/[0.06]" : "border-ivory/10 hover:border-ivory/30")}>
                <p className="font-display text-2xl">{s.name}</p>
                <p className="mt-3 flex items-start gap-2 text-sm text-ivory/65"><IconPin width={16} className="mt-0.5 shrink-0 text-gold" />{tx(s.address)}</p>
                <p className="mt-2 flex items-center gap-2 text-sm text-ivory/65"><IconClock width={16} className="text-gold" />{s.hours}</p>
                {s.phone && <p className="mt-2 flex items-center gap-2 text-sm text-ivory/65"><IconPhone width={16} className="text-gold" />{s.phone}</p>}
                <div className="mt-4 flex flex-wrap gap-2">{s.services.map((x) => <span key={x} className="border border-ivory/15 px-2 py-1 text-[10px] tracking-[0.12em] text-ivory/55 uppercase">{svc[x] ?? x}</span>)}</div>
              </button>
            </li>
          ))}
        </ul>
        {store && (
          <div className="relative min-h-[420px] overflow-hidden border border-ivory/10">
            <iframe key={store.id} title={store.name} src={`https://www.google.com/maps?q=${store.lat},${store.lng}&z=14&output=embed`} className="absolute inset-0 h-full w-full grayscale-[.85] invert-[.9] hue-rotate-180 contrast-[.9]" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
            <div className="absolute right-4 bottom-4 left-4 flex flex-wrap gap-3">
              <a href={`https://www.google.com/maps/dir/?api=1&destination=${store.lat},${store.lng}`} target="_blank" rel="noopener noreferrer" className="btn btn-gold h-11">{t.stores.directions}</a>
              {store.phone && <a href={`tel:${store.phone.replace(/\s/g, "")}`} className="btn btn-dark h-11">{t.stores.call}</a>}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ───────────────────────────── Gift cards ─────────────────────────────
export function GiftCardsView() {
  const { t, price } = useI18n();
  const toast = useToast();
  const addGift = useShop((s) => s.addGiftCard);
  const [amount, setAmount] = useState(GIFT_CARD_AMOUNTS[1]);
  const [recipient, setRecipient] = useState("");
  const [message, setMessage] = useState("");
  const mx = useMotionValue(0), my = useMotionValue(0);
  const rx = useSpring(useTransform(my, [-0.5, 0.5], [12, -12]), { stiffness: 150, damping: 15 });
  const ry = useSpring(useTransform(mx, [-0.5, 0.5], [-16, 16]), { stiffness: 150, damping: 15 });
  const shine = useTransform(mx, [-0.5, 0.5], ["0%", "100%"]);
  return (
    <div className="mx-auto grid max-w-[1400px] items-center gap-16 px-6 pt-36 pb-28 md:px-10 md:pt-44 lg:grid-cols-2">
      <div style={{ perspective: 1200 }} onMouseMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); mx.set((e.clientX - r.left) / r.width - 0.5); my.set((e.clientY - r.top) / r.height - 0.5); }} onMouseLeave={() => { mx.set(0); my.set(0); }}>
        <motion.div style={{ rotateX: rx, rotateY: ry, transformStyle: "preserve-3d" }} initial={{ opacity: 0, y: 40, rotateZ: -6 }} animate={{ opacity: 1, y: 0, rotateZ: -3 }} transition={{ duration: 1.2 }} className="relative mx-auto aspect-[1.586] w-full max-w-[560px] overflow-hidden rounded-2xl bg-gradient-to-br from-gold-light via-gold to-gold-deep p-8 text-ink shadow-[0_60px_120px_-30px_rgba(0,0,0,.9)]">
          <motion.div className="pointer-events-none absolute inset-0 bg-[linear-gradient(110deg,transparent_30%,rgba(255,255,255,.55)_50%,transparent_70%)] bg-[length:250%_100%]" style={{ backgroundPositionX: shine }} />
          <div className="relative flex h-full flex-col justify-between">
            <div className="flex items-start justify-between"><span className="font-display text-4xl tracking-[0.4em]">LUXÉ</span><span className="text-[10px] tracking-[0.3em] uppercase">Gift card</span></div>
            <div>
              <p className="font-display text-5xl tabular-nums">{formatUZS(amount)}</p>
              <p className="mt-2 min-h-5 text-sm italic opacity-80">{recipient ? `— ${recipient}` : ""}</p>
            </div>
          </div>
        </motion.div>
      </div>
      <div>
        <SplitText as="h1" text={t.gift.title} immediate className="font-display text-[clamp(3rem,7vw,6rem)] leading-none" />
        <p className="mt-6 max-w-md text-ivory/60">{t.gift.text}</p>
        <p className="label mt-12 mb-4 text-ivory/50">{t.gift.amount}</p>
        <div className="flex flex-wrap gap-3" role="radiogroup">
          {GIFT_CARD_AMOUNTS.map((a) => (
            <button key={a} role="radio" aria-checked={a === amount} onClick={() => setAmount(a)} className={cn("border px-5 py-3 text-sm tabular-nums transition-colors", a === amount ? "border-gold bg-gold/10 text-gold" : "border-ivory/15 hover:border-ivory/40")}>{price(a)}</button>
          ))}
        </div>
        <label className="mt-10 block"><span className="label text-ivory/50">{t.gift.recipient}</span><input value={recipient} maxLength={60} onChange={(e) => setRecipient(e.target.value)} className="field" /></label>
        <label className="mt-6 block"><span className="label text-ivory/50">{t.gift.message}</span><textarea value={message} maxLength={300} onChange={(e) => setMessage(e.target.value)} rows={3} className="field resize-none" /></label>
        <button onClick={() => { addGift(amount, recipient, message); toast(t.product.added); }} className="btn btn-gold mt-10" data-testid="add-giftcard">{t.gift.add}</button>
        <p className="mt-4 text-xs text-ivory/40">{t.gift.note}</p>
      </div>
    </div>
  );
}

// ───────────────────────────── Contact ─────────────────────────────
export function ContactView() {
  const { t } = useI18n();
  const session = useSession();
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [phone, setPhone] = useState("+998 ");
  return (
    <div className="mx-auto grid max-w-[1400px] gap-16 px-6 pt-36 pb-28 md:px-10 md:pt-44 lg:grid-cols-2">
      <div>
        <SplitText as="h1" text={t.contact.title} immediate className="font-display text-[clamp(2.8rem,6vw,5.5rem)] leading-none" />
        <p className="mt-6 max-w-md text-ivory/60">{t.contact.text}</p>
      </div>
      {state === "done" ? (
        <p className="font-display self-center text-3xl text-gold" role="status">{t.contact.sent}</p>
      ) : (
        <form
          className="grid gap-7"
          onSubmit={async (e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            if (!normalizeUzPhone(phone) && !f.get("email")) return setState("error");
            setState("sending");
            const r = await fetch("/api/inquiries", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name: f.get("name"), email: f.get("email"), phone, topic: f.get("topic"), message: f.get("message") }) });
            setState(r.ok ? "done" : "error");
          }}
        >
          <label><span className="label text-ivory/50">{t.checkout.name}</span><input name="name" required defaultValue={session?.name} className="field" /></label>
          <div className="grid gap-7 sm:grid-cols-2">
            <label><span className="label text-ivory/50">{t.checkout.phone}</span><input value={phone} onChange={(e) => setPhone(maskUzPhone(e.target.value))} inputMode="tel" className="field" /></label>
            <label><span className="label text-ivory/50">Email</span><input name="email" type="email" defaultValue={session?.email} className="field" /></label>
          </div>
          <label><span className="label text-ivory/50">{t.contact.topic}</span>
            <select name="topic" className="field">{Object.entries(t.contact.topics).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
          </label>
          <label><span className="label text-ivory/50">{t.contact.message}</span><textarea name="message" required minLength={5} rows={5} className="field resize-none" /></label>
          <button className="btn btn-gold justify-self-start" disabled={state === "sending"}>{t.contact.send}</button>
          {state === "error" && <p className="text-sm text-red-300" role="alert">{t.common.error}</p>}
        </form>
      )}
    </div>
  );
}

// ───────────────────────────── Account ─────────────────────────────
export function AuthView({ devAdmin }: { devAdmin: { email: string; password: string } | null }) {
  const { t } = useI18n();
  const router = useRouter();
  const sp = useSearchParams();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <div className="mx-auto max-w-md px-6 pt-40 pb-32 md:pt-48">
      <h1 className="font-display text-6xl">{mode === "in" ? t.account.signIn : t.account.signUp}</h1>
      <form
        className="mt-12 space-y-7"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setErr(null);
          const f = Object.fromEntries(new FormData(e.currentTarget));
          const r = await fetch(`/api/auth/${mode === "in" ? "login" : "register"}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(f) });
          const d = await r.json().catch(() => ({}));
          setBusy(false);
          if (!r.ok) return setErr(mode === "in" ? t.account.error : d.error === "exists" ? "Email already registered" : t.common.error);
          router.push(sp.get("next") ?? (d.role === "customer" ? "/account" : "/admin"));
          router.refresh();
        }}
      >
        {mode === "up" && <label className="block"><span className="label text-ivory/50">{t.account.name}</span><input name="name" required className="field" /></label>}
        <label className="block"><span className="label text-ivory/50">{t.account.email}</span><input name="email" type="email" required autoComplete="email" className="field" data-testid="auth-email" /></label>
        <label className="block"><span className="label text-ivory/50">{t.account.password}</span><input name="password" type="password" required minLength={mode === "up" ? 8 : 1} autoComplete={mode === "in" ? "current-password" : "new-password"} className="field" data-testid="auth-password" /></label>
        {mode === "up" && <label className="block"><span className="label text-ivory/50">{t.account.phone}</span><input name="phone" inputMode="tel" defaultValue="+998 " className="field" /></label>}
        <button className="btn btn-gold w-full" disabled={busy} data-testid="auth-submit">{mode === "in" ? t.account.signIn : t.account.signUp}</button>
        {err && <p className="text-sm text-red-300" role="alert">{err}</p>}
      </form>
      <p className="mt-8 text-sm text-ivory/55">
        {mode === "in" ? t.account.noAccount : t.account.haveAccount}{" "}
        <button onClick={() => setMode(mode === "in" ? "up" : "in")} className="text-gold underline-offset-4 hover:underline">{mode === "in" ? t.account.signUp : t.account.signIn}</button>
      </p>
      {devAdmin && (
        <p className="mt-10 border border-ivory/10 p-4 text-xs leading-relaxed text-ivory/45">
          Development admin (disabled in production unless ADMIN_EMAIL / ADMIN_PASSWORD are set): <span className="text-ivory/75">{devAdmin.email}</span> / <span className="text-ivory/75">{devAdmin.password}</span>
        </p>
      )}
    </div>
  );
}

export function AccountView({ orders }: { orders: Order[] }) {
  const { t, price } = useI18n();
  const session = useSession();
  const router = useRouter();
  return (
    <div className="mx-auto max-w-5xl px-6 pt-36 pb-28 md:pt-44">
      <p className="eyebrow">{t.account.welcome}</p>
      <h1 className="font-display mt-4 text-[clamp(2.8rem,6vw,5rem)] leading-none">{session?.name || session?.email}</h1>
      <div className="mt-8 flex flex-wrap gap-4">
        {session && session.role !== "customer" && <Link href="/admin" className="btn btn-gold">{t.account.admin}</Link>}
        <Link href="/wishlist" className="btn btn-ghost">{t.nav.wishlist}</Link>
        <button onClick={async () => { await fetch("/api/auth/logout", { method: "POST" }); router.push("/"); router.refresh(); }} className="btn btn-ghost">{t.account.signOut}</button>
      </div>
      <h2 className="font-display mt-20 mb-8 text-4xl">{t.account.orders}</h2>
      {orders.length === 0 ? (
        <p className="text-ivory/50">{t.account.noOrders}</p>
      ) : (
        <ul className="divide-y divide-ivory/10 border-y border-ivory/10">
          {orders.map((o) => (
            <li key={o.id}>
              <Link href={`/order/${o.id}`} className="flex flex-wrap items-center justify-between gap-4 py-5 hover:text-gold">
                <span className="font-display text-xl">{o.number}</span>
                <span className="text-sm text-ivory/50">{new Date(o.createdAt).toLocaleDateString()}</span>
                <span className="text-sm">{t.status[o.status]}</span>
                <span className="tabular-nums">{price(o.total)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
