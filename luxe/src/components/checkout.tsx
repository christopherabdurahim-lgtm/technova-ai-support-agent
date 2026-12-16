"use client";
import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { useI18n, useSession } from "./providers";
import { useCartLines } from "./cart-drawer";
import { useShop } from "@/store/shop";
import { maskUzPhone, normalizeUzPhone, cn } from "@/lib/format";
import { regions } from "@/lib/regions";
import { IconGift } from "./icons";
import type { PaymentMethod, StoreBranch } from "@/lib/types";

type Quote = { subtotal: number; discount: number; deliveryFee: number; total: number; promoCode: string | null };

export function Checkout({ methods, stores }: { methods: Record<PaymentMethod, boolean>; stores: StoreBranch[] }) {
  const { t, price, locale, tx } = useI18n();
  const session = useSession();
  const router = useRouter();
  const { lines, subtotal, hydrated } = useCartLines();
  const clearCart = useShop((s) => s.clearCart);
  const [form, setForm] = useState({ name: session?.name ?? "", phone: "+998 ", email: session?.email ?? "", region: "tashkent-city", city: "", street: "", notes: "", storeId: stores[0]?.id ?? "" });
  const [delivery, setDelivery] = useState<"courier" | "pickup">("courier");
  const [payment, setPayment] = useState<PaymentMethod>("cash");
  const [promoInput, setPromoInput] = useState("");
  const [promo, setPromo] = useState<string | null>(null);
  const [promoMsg, setPromoMsg] = useState<string | null>(null);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const payload = lines.map(({ line }) => ({ kind: line.kind, productId: line.productId, ml: line.ml, qty: line.qty, amount: line.amount, recipient: line.recipient, message: line.message }));
  const key = JSON.stringify([payload, promo, form.region, delivery]);

  useEffect(() => {
    if (!payload.length) return;
    const ctl = new AbortController();
    fetch("/api/cart/quote", { method: "POST", signal: ctl.signal, headers: { "content-type": "application/json" }, body: JSON.stringify({ lines: payload, promoCode: promo, region: form.region, delivery }) })
      .then((r) => r.json())
      .then((d) => {
        if (d.error === "invalid_promo") {
          setPromo(null);
          setPromoMsg(t.checkout.promoInvalid);
        } else if (!d.error) setQuote(d);
      })
      .catch(() => {});
    return () => ctl.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setForm((f) => ({ ...f, [k]: k === "phone" ? maskUzPhone(e.target.value) : e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (form.name.trim().length < 2) errs.name = t.checkout.required;
    if (!normalizeUzPhone(form.phone)) errs.phone = t.checkout.invalidPhone;
    if (delivery === "courier" && !form.city.trim()) errs.city = t.checkout.required;
    if (delivery === "courier" && form.street.trim().length < 4) errs.street = t.checkout.required;
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSubmitting(true);
    setServerError(null);
    const store = stores.find((s) => s.id === form.storeId);
    const res = await fetch("/api/orders", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        lines: payload,
        customer: { name: form.name.trim(), phone: form.phone, email: form.email.trim() },
        address: delivery === "courier" ? { region: form.region, city: form.city.trim(), street: form.street.trim(), notes: form.notes.trim() } : { region: "pickup", city: store?.city ?? "", street: store ? `${store.name} — ${tx(store.address)}` : "", notes: form.notes.trim() },
        delivery,
        paymentMethod: payment,
        promoCode: promo,
        locale,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setSubmitting(false);
      setServerError(data.error === "out_of_stock" ? t.product.outOfStock : t.common.error);
      return;
    }
    clearCart();
    if (["click", "payme", "uzum"].includes(payment)) {
      const pay = await fetch(`/api/payments/${payment}/create`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ orderId: data.id }) }).then((r) => r.json()).catch(() => ({}));
      if (pay.url) {
        window.location.href = pay.url;
        return;
      }
    }
    router.push(`/order/${data.id}`);
  };

  if (hydrated && lines.length === 0)
    return (
      <div className="mx-auto max-w-3xl px-6 pt-44 pb-32 text-center">
        <h1 className="font-display text-6xl">{t.checkout.title}</h1>
        <p className="font-display mt-8 text-2xl text-ivory/55">{t.cart.empty}</p>
        <Link href="/collection" className="btn btn-gold mt-10">{t.hero.explore}</Link>
      </div>
    );

  const q = quote ?? { subtotal, discount: 0, deliveryFee: 0, total: subtotal, promoCode: null };
  const Err = ({ k }: { k: string }) => (errors[k] ? <p className="mt-1.5 text-xs text-red-300" role="alert">{errors[k]}</p> : null);

  return (
    <form onSubmit={submit} noValidate className="mx-auto grid max-w-[1400px] gap-14 px-6 pt-36 pb-28 md:px-10 md:pt-44 lg:grid-cols-[1.3fr_1fr]">
      <div className="space-y-14">
        <h1 className="font-display text-[clamp(3rem,7vw,6rem)] leading-none">{t.checkout.title}</h1>

        <Section n="01" title={t.checkout.contact}>
          <div className="grid gap-6 sm:grid-cols-2">
            <label className="sm:col-span-2"><span className="label text-ivory/50">{t.checkout.name}</span><input value={form.name} onChange={set("name")} autoComplete="name" className="field" data-testid="co-name" /><Err k="name" /></label>
            <label><span className="label text-ivory/50">{t.checkout.phone}</span><input value={form.phone} onChange={set("phone")} inputMode="tel" autoComplete="tel" placeholder="+998 90 123 45 67" className="field tabular-nums" data-testid="co-phone" /><Err k="phone" /></label>
            <label><span className="label text-ivory/50">{t.checkout.email}</span><input type="email" value={form.email} onChange={set("email")} autoComplete="email" className="field" /></label>
          </div>
        </Section>

        <Section n="02" title={t.checkout.delivery}>
          <div className="mb-8 grid grid-cols-2 gap-3">
            {(["courier", "pickup"] as const).map((d) => (
              <button type="button" key={d} onClick={() => setDelivery(d)} aria-pressed={delivery === d} className={cn("border px-5 py-4 text-left text-sm transition-colors", delivery === d ? "border-gold bg-gold/[0.07]" : "border-ivory/15 hover:border-ivory/40")}>
                {d === "courier" ? t.checkout.courier : t.checkout.pickup}
              </button>
            ))}
          </div>
          {delivery === "courier" ? (
            <div className="grid gap-6 sm:grid-cols-2">
              <label><span className="label text-ivory/50">{t.checkout.region}</span>
                <select value={form.region} onChange={set("region")} className="field" data-testid="co-region">
                  {regions.map((r) => <option key={r.id} value={r.id}>{r[locale]}</option>)}
                </select>
              </label>
              <label><span className="label text-ivory/50">{t.checkout.city}</span><input value={form.city} onChange={set("city")} autoComplete="address-level2" className="field" data-testid="co-city" /><Err k="city" /></label>
              <label className="sm:col-span-2"><span className="label text-ivory/50">{t.checkout.street}</span><input value={form.street} onChange={set("street")} autoComplete="street-address" className="field" data-testid="co-street" /><Err k="street" /></label>
              <label className="sm:col-span-2"><span className="label text-ivory/50">{t.checkout.notes}</span><input value={form.notes} onChange={set("notes")} className="field" /></label>
            </div>
          ) : (
            <div className="grid gap-3">
              {stores.map((s) => (
                <label key={s.id} className={cn("flex cursor-pointer items-start gap-4 border p-4 transition-colors", form.storeId === s.id ? "border-gold bg-gold/[0.05]" : "border-ivory/15")}>
                  <input type="radio" name="store" checked={form.storeId === s.id} onChange={() => setForm((f) => ({ ...f, storeId: s.id }))} className="mt-1 accent-[#c8a86b]" />
                  <span><span className="block">{s.name}</span><span className="text-xs text-ivory/50">{tx(s.address)} · {s.hours}</span></span>
                </label>
              ))}
            </div>
          )}
        </Section>

        <Section n="03" title={t.checkout.payment}>
          <div className="grid gap-3">
            {(["cash", "card_on_delivery", "click", "payme", "uzum"] as PaymentMethod[]).map((m) => {
              const available = methods[m];
              const label = m === "cash" ? t.checkout.cash : m === "card_on_delivery" ? t.checkout.card : `${t.checkout.online} — ${m === "click" ? "Click" : m === "payme" ? "Payme" : "Uzum Bank"}`;
              return (
                <label key={m} className={cn("flex items-center justify-between gap-4 border p-4 transition-colors", !available ? "cursor-not-allowed border-ivory/5 opacity-45" : payment === m ? "cursor-pointer border-gold bg-gold/[0.05]" : "cursor-pointer border-ivory/15")}>
                  <span className="flex items-center gap-4">
                    <input type="radio" name="payment" disabled={!available} checked={payment === m} onChange={() => setPayment(m)} className="accent-[#c8a86b]" data-testid={`pay-${m}`} />
                    <span className="text-sm">{label}</span>
                  </span>
                  {!available && <span className="text-[10px] tracking-[0.18em] text-ivory/50 uppercase">{t.checkout.unavailable}</span>}
                </label>
              );
            })}
          </div>
          <p className="mt-4 text-xs leading-relaxed text-ivory/40">{t.checkout.onlineNote}</p>
        </Section>
      </div>

      <aside className="lg:sticky lg:top-28 lg:self-start">
        <div className="border border-gold/20 bg-coal/80 p-6 md:p-8">
          <h2 className="font-display mb-6 text-3xl">{t.checkout.summary}</h2>
          <ul className="max-h-80 space-y-4 overflow-y-auto pt-2 pr-1" data-lenis-prevent>
            {lines.map(({ line, product, brand, unit }) => (
              <li key={line.key} className="flex items-center gap-4">
                <div className="product-stage relative h-16 w-13 shrink-0" style={{ ["--tint" as string]: product?.bottle.liquid ?? "#c8a86b" }}>
                  {product ? <Image src={product.images[0]} alt="" fill sizes="52px" className="object-contain" /> : <IconGift className="absolute inset-0 m-auto text-gold" />}
                  <span className="absolute -top-2 -right-2 grid h-5 w-5 place-items-center rounded-full bg-ivory text-[10px] text-ink">{line.qty}</span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] tracking-[0.2em] text-gold uppercase">{brand}</p>
                  <p className="truncate text-sm">{product ? `${product.name} · ${line.ml} ${t.common.ml}` : t.cart.giftcard}</p>
                </div>
                <span className="text-sm tabular-nums">{price(unit * line.qty)}</span>
              </li>
            ))}
          </ul>

          <div className="mt-6 flex gap-2 border-t border-ivory/10 pt-6">
            <input value={promoInput} onChange={(e) => setPromoInput(e.target.value.toUpperCase())} placeholder={t.checkout.promo} className="field-box uppercase" aria-label={t.checkout.promo} data-testid="co-promo" />
            <button type="button" onClick={() => { setPromoMsg(null); setPromo(promoInput.trim() || null); }} className="btn btn-ghost h-auto !px-4">{t.checkout.applyPromo}</button>
          </div>
          {promoMsg && <p className="mt-2 text-xs text-red-300">{promoMsg}</p>}
          {q.promoCode && <p className="mt-2 text-xs text-gold">{t.checkout.promoApplied}: {q.promoCode}</p>}

          <dl className="mt-6 space-y-2.5 text-sm">
            <div className="flex justify-between"><dt className="text-ivory/60">{t.cart.subtotal}</dt><dd className="tabular-nums">{price(q.subtotal)}</dd></div>
            {q.discount > 0 && <div className="flex justify-between text-gold"><dt>{t.checkout.discount}</dt><dd className="tabular-nums">−{price(q.discount)}</dd></div>}
            <div className="flex justify-between"><dt className="text-ivory/60">{t.checkout.deliveryFee}</dt><dd className="tabular-nums">{q.deliveryFee ? price(q.deliveryFee) : t.checkout.free}</dd></div>
            <div className="flex items-baseline justify-between border-t border-ivory/10 pt-4"><dt className="label">{t.checkout.total}</dt><dd className="font-display text-3xl tabular-nums" data-testid="co-total">{price(q.total)}</dd></div>
          </dl>
          <motion.button whileTap={{ scale: 0.98 }} disabled={submitting} className="btn btn-gold mt-8 w-full" data-testid="place-order">{submitting ? t.checkout.placing : t.checkout.place}</motion.button>
          {serverError && <p className="mt-3 text-sm text-red-300" role="alert">{serverError}</p>}
          <p className="mt-4 text-[11px] text-ivory/35">{t.checkout.priceNote} {t.demo.banner}</p>
        </div>
      </aside>
    </form>
  );
}

function Section({ n, title, children }: { n: string; title: string; children: React.ReactNode }) {
  return (
    <section>
      <div className="mb-8 flex items-baseline gap-4 border-b border-ivory/10 pb-4">
        <span className="font-display text-2xl text-gold/60">{n}</span>
        <h2 className="font-display text-3xl">{title}</h2>
      </div>
      {children}
    </section>
  );
}
