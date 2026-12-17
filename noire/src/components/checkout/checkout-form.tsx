"use client";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useTransition } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, Banknote, ChevronDown, CreditCard, Landmark, Loader2, Lock } from "lucide-react";
import { submitCheckout, type CheckoutInput } from "@/actions/checkout";
import { cartCount, cartSubtotal, useCart } from "@/stores/cart";
import { useCartSync } from "@/hooks/use-cart-sync";
import { useMoney, useSettings } from "@/components/providers/settings-provider";
import { computeTotals } from "@/lib/pricing";
import { cn } from "@/lib/utils";

type Props = {
  user: { name: string; email: string; phone: string } | null;
  address: { line1: string; line2: string; city: string; postalCode: string; country: string } | null;
  cancelledOrder: string | null;
};

export function CheckoutForm({ user, address, cancelledOrder }: Props) {
  const router = useRouter();
  const settings = useSettings();
  const money = useMoney();
  const lines = useCart((s) => s.lines);
  const hydrated = useCart((s) => s.hydrated);
  const { sync, notice } = useCartSync();
  const [pending, start] = useTransition();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(cancelledOrder ? `Payment for order ${cancelledOrder} was cancelled. Your bag is still here — you can try again.` : null);
  const [summaryOpen, setSummaryOpen] = useState(false);

  const paymentOptions = useMemo(
    () => [
      { id: "card" as const, label: "Credit or debit card", hint: settings.cardPaymentsAvailable ? "Visa, Mastercard, Amex, Apple Pay — processed securely by Stripe." : "Card payments are not yet enabled for this store.", icon: CreditCard, enabled: settings.cardPaymentsAvailable, visible: settings.paymentMethods.card },
      { id: "cod" as const, label: "Pay on delivery", hint: "Pay the courier by card or cash when your order arrives.", icon: Banknote, enabled: settings.paymentMethods.cod, visible: settings.paymentMethods.cod },
      { id: "bank_transfer" as const, label: "Bank transfer", hint: "We ship once your transfer arrives. Details on the next page.", icon: Landmark, enabled: settings.paymentMethods.bankTransfer, visible: settings.paymentMethods.bankTransfer },
    ].filter((o) => o.visible),
    [settings],
  );

  const [form, setForm] = useState({
    email: user?.email ?? "",
    customerName: user?.name ?? "",
    phone: user?.phone ?? "",
    addressLine1: address?.line1 ?? "",
    addressLine2: address?.line2 ?? "",
    city: address?.city ?? "",
    postalCode: address?.postalCode ?? "",
    country: address?.country ?? settings.shippingCountries[0] ?? "",
    notes: "",
    shippingMethod: settings.shippingMethods[0]?.id ?? "",
    paymentMethod: (paymentOptions.find((o) => o.enabled)?.id ?? "cod") as CheckoutInput["paymentMethod"],
    saveAddress: Boolean(user),
  });
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    if (errors[k]) setErrors((x) => ({ ...x, [k]: "" }));
  };

  useEffect(() => { if (hydrated) void sync(); }, [hydrated, sync]);

  const subtotal = cartSubtotal(lines);
  const method = settings.shippingMethods.find((m) => m.id === form.shippingMethod);
  const totals = computeTotals({ subtotal, method, taxRate: settings.taxRate, taxIncluded: settings.taxIncluded });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    start(async () => {
      const res = await submitCheckout({ ...form, items: lines.map((l) => ({ variantId: l.variantId, quantity: l.quantity })) });
      if (!res.ok) {
        setErrors(res.errors ?? {});
        setMessage(res.message);
        void sync();
        const first = res.errors && Object.keys(res.errors).find((k) => res.errors![k]);
        if (first) document.getElementById(`f-${first}`)?.focus();
        else window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
      if (res.redirectUrl.startsWith("http") && !res.redirectUrl.startsWith(window.location.origin)) window.location.href = res.redirectUrl;
      else router.push(res.redirectUrl.replace(window.location.origin, ""));
    });
  };

  if (!hydrated) return <div className="container-x min-h-[70vh] pt-40"><div className="skeleton h-14 w-72 rounded-xl" /></div>;
  if (lines.length === 0)
    return (
      <div className="container-x flex min-h-[70vh] flex-col items-center justify-center pt-32 text-center">
        <h1 className="display text-6xl">Your bag is empty</h1>
        <p className="mt-4 text-smoke">Add something beautiful before checking out.</p>
        <Link href="/shop" className="btn btn-primary mt-8">Go to the shop</Link>
      </div>
    );

  const field = (k: keyof typeof form, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div className={props.className}>
      <label htmlFor={`f-${k}`} className="label">{label}</label>
      <input id={`f-${k}`} name={k} value={String(form[k])} onChange={set(k)} aria-invalid={!!errors[k]} aria-describedby={errors[k] ? `e-${k}` : undefined} {...props} className="field" />
      {errors[k] && <p id={`e-${k}`} className="mt-1.5 text-xs text-red-300">{errors[k]}</p>}
    </div>
  );

  const summary = (
    <div>
      <ul className="space-y-4">
        {lines.map((l) => (
          <li key={l.variantId} className="flex items-center gap-4">
            <div className="relative aspect-[4/5] w-16 shrink-0 overflow-hidden rounded-xl bg-panel">
              {l.image && <Image src={l.image} alt="" fill sizes="64px" className="object-cover" />}
              <span className="absolute right-1 top-1 grid size-5 place-items-center rounded-full bg-bone font-mono text-[0.6rem] text-ink">{l.quantity}</span>
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm">{l.name}</p>
              <p className="text-xs text-smoke">{l.color} · {l.size}</p>
            </div>
            <p className="font-mono text-sm">{money(l.price * l.quantity)}</p>
          </li>
        ))}
      </ul>
      <dl className="mt-6 space-y-3 border-t border-line pt-6 text-sm">
        <div className="flex justify-between"><dt className="text-smoke">Subtotal</dt><dd className="font-mono">{money(totals.subtotal)}</dd></div>
        <div className="flex justify-between"><dt className="text-smoke">Shipping · {method?.label}</dt><dd className="font-mono">{totals.shipping === 0 ? "Free" : money(totals.shipping)}</dd></div>
        <div className="flex justify-between"><dt className="text-smoke">{settings.taxIncluded ? `Incl. VAT (${settings.taxRate}%)` : `Tax (${settings.taxRate}%)`}</dt><dd className="font-mono">{money(totals.tax)}</dd></div>
        <div className="flex items-baseline justify-between border-t border-line pt-4">
          <dt className="eyebrow !text-bone">Total</dt>
          <dd className="font-display text-3xl" data-testid="checkout-total">{money(totals.total)}</dd>
        </div>
      </dl>
    </div>
  );

  return (
    <div className="container-x pt-28 md:pt-36">
      <Link href="/cart" className="inline-flex items-center gap-2 text-sm text-smoke hover:text-bone"><ArrowLeft className="size-4" /> Back to bag</Link>
      <h1 className="display mt-4 text-5xl md:text-7xl">Checkout</h1>

      {/* mobile summary toggle */}
      <div className="mt-6 rounded-2xl border border-line lg:hidden">
        <button type="button" onClick={() => setSummaryOpen((v) => !v)} aria-expanded={summaryOpen} className="flex w-full items-center justify-between p-4 text-sm">
          <span className="flex items-center gap-2">{summaryOpen ? "Hide" : "Show"} order summary ({cartCount(lines)}) <ChevronDown className={cn("size-4 transition", summaryOpen && "rotate-180")} /></span>
          <span className="font-display text-xl">{money(totals.total)}</span>
        </button>
        <AnimatePresence initial={false}>
          {summaryOpen && (
            <motion.div initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }} className="overflow-hidden">
              <div className="border-t border-line p-4">{summary}</div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {(message || notice) && (
        <div className="mt-6 space-y-2" role="alert">
          {message && <p className="rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-200" data-testid="checkout-error">{message}</p>}
          {notice && <p className="rounded-xl bg-accent/10 px-4 py-3 text-sm text-accent">{notice}</p>}
        </div>
      )}

      <form onSubmit={submit} noValidate className="grid gap-12 py-10 lg:grid-cols-[1fr_27rem] lg:gap-16">
        <div className="space-y-12">
          <section aria-labelledby="s-contact">
            <h2 id="s-contact" className="flex items-baseline gap-3 font-display text-3xl"><span className="font-mono text-xs text-primary">01</span>Contact</h2>
            {!user && <p className="mt-2 text-sm text-smoke">Have an account? <Link href="/login?next=/checkout" className="link-underline text-bone">Sign in</Link> for faster checkout and order tracking.</p>}
            <div className="mt-6 grid gap-4 md:grid-cols-2">
              {field("email", "Email", { type: "email", autoComplete: "email", className: "md:col-span-2" })}
              {field("customerName", "Full name", { autoComplete: "name" })}
              {field("phone", "Phone", { type: "tel", autoComplete: "tel" })}
            </div>
          </section>

          <section aria-labelledby="s-delivery">
            <h2 id="s-delivery" className="flex items-baseline gap-3 font-display text-3xl"><span className="font-mono text-xs text-primary">02</span>Delivery address</h2>
            <div className="mt-6 grid gap-4 md:grid-cols-2">
              {field("addressLine1", "Street address", { autoComplete: "address-line1", className: "md:col-span-2" })}
              {field("addressLine2", "Apartment, suite (optional)", { autoComplete: "address-line2", className: "md:col-span-2" })}
              {field("city", "City", { autoComplete: "address-level2" })}
              {field("postalCode", "Postal code", { autoComplete: "postal-code" })}
              <div className="md:col-span-2">
                <label htmlFor="f-country" className="label">Country</label>
                <select id="f-country" value={form.country} onChange={set("country")} className="field" autoComplete="country-name" aria-invalid={!!errors.country}>
                  {settings.shippingCountries.map((c) => <option key={c}>{c}</option>)}
                </select>
              </div>
              <div className="md:col-span-2">
                <label htmlFor="f-notes" className="label">Delivery notes (optional)</label>
                <textarea id="f-notes" value={form.notes} onChange={set("notes")} rows={2} className="field !min-h-0" placeholder="Door code, preferred time…" />
              </div>
              {user && (
                <label className="flex items-center gap-3 text-sm text-smoke md:col-span-2">
                  <input type="checkbox" checked={form.saveAddress} onChange={(e) => setForm((f) => ({ ...f, saveAddress: e.target.checked }))} className="size-4 accent-[var(--brand-primary)]" />
                  Save this address to my account
                </label>
              )}
            </div>
          </section>

          <section aria-labelledby="s-shipping">
            <h2 id="s-shipping" className="flex items-baseline gap-3 font-display text-3xl"><span className="font-mono text-xs text-primary">03</span>Delivery method</h2>
            <div className="mt-6 space-y-3" role="radiogroup">
              {settings.shippingMethods.map((m) => {
                const price = m.freeOver !== null && subtotal >= m.freeOver ? 0 : m.price;
                return (
                  <label key={m.id} className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl border border-line p-4 transition has-[:checked]:border-primary has-[:checked]:bg-primary/5">
                    <span className="flex items-center gap-4">
                      <input type="radio" name="shippingMethod" value={m.id} checked={form.shippingMethod === m.id} onChange={set("shippingMethod")} className="size-4 accent-[var(--brand-primary)]" />
                      <span><span className="block font-medium">{m.label}</span><span className="text-sm text-smoke">{m.description}</span></span>
                    </span>
                    <span className="font-mono text-sm">{price === 0 ? "Free" : money(price)}</span>
                  </label>
                );
              })}
            </div>
          </section>

          <section aria-labelledby="s-payment">
            <h2 id="s-payment" className="flex items-baseline gap-3 font-display text-3xl"><span className="font-mono text-xs text-primary">04</span>Payment</h2>
            <div className="mt-6 space-y-3" role="radiogroup">
              {paymentOptions.map((o) => (
                <label key={o.id} className={cn("flex items-start gap-4 rounded-2xl border border-line p-4 transition has-[:checked]:border-primary has-[:checked]:bg-primary/5", o.enabled ? "cursor-pointer" : "cursor-not-allowed opacity-50")} data-testid={`pay-${o.id}`}>
                  <input type="radio" name="paymentMethod" value={o.id} disabled={!o.enabled} checked={form.paymentMethod === o.id} onChange={set("paymentMethod")} className="mt-1 size-4 accent-[var(--brand-primary)]" />
                  <o.icon className="mt-0.5 size-5 shrink-0 text-smoke" strokeWidth={1.4} />
                  <span><span className="block font-medium">{o.label}</span><span className="text-sm text-smoke">{o.hint}</span></span>
                </label>
              ))}
            </div>
            {errors.paymentMethod && <p className="mt-2 text-xs text-red-300">{errors.paymentMethod}</p>}
          </section>

          <div className="lg:hidden">
            <button disabled={pending} className="btn btn-primary h-14 w-full" data-testid="place-order-mobile">
              {pending ? <Loader2 className="size-4 animate-spin" /> : <><Lock className="size-4" /> {form.paymentMethod === "card" ? "Continue to payment" : "Place order"} · {money(totals.total)}</>}
            </button>
          </div>
        </div>

        <aside className="hidden h-fit rounded-3xl border border-line p-6 lg:sticky lg:top-28 lg:block">
          <h2 className="eyebrow mb-6 !text-bone">Order summary</h2>
          {summary}
          <button disabled={pending} className="btn btn-primary mt-6 h-14 w-full" data-testid="place-order">
            {pending ? <Loader2 className="size-4 animate-spin" /> : <><Lock className="size-4" /> {form.paymentMethod === "card" ? "Continue to payment" : "Place order"}</>}
          </button>
          <p className="mt-4 text-center text-xs text-mist">
            {form.paymentMethod === "card" ? "You'll be redirected to Stripe to pay securely." : "No payment is taken now."} By placing your order you agree to our terms of sale.
          </p>
        </aside>
      </form>
    </div>
  );
}
