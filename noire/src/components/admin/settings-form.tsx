"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Loader2, Plus, Trash2 } from "lucide-react";
import type { StoreSettings } from "@/db/schema";
import { saveSettings } from "@/actions/admin/settings";
import { CURRENCIES } from "@/config/currencies";
import { cn } from "@/lib/utils";

type Ship = { id: string; label: string; description: string; price: number; freeOver: number | null };
type Form = Omit<StoreSettings, "shippingMethods" | "logoImage"> & { logoImage: string; shippingMethods: Ship[] };

function Section({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-6 border-b border-line py-8 lg:grid-cols-[16rem_1fr]">
      <div><h2 className="text-sm font-medium">{title}</h2>{description && <p className="mt-1 text-xs text-mist">{description}</p>}</div>
      <div className="space-y-4">{children}</div>
    </section>
  );
}

export function SettingsForm({ initial, stripeConfigured }: { initial: StoreSettings; stripeConfigured: boolean }) {
  const router = useRouter();
  const [f, setF] = useState<Form>({
    ...initial,
    logoImage: initial.logoImage ?? "",
    shippingMethods: initial.shippingMethods.map((m) => ({ ...m, price: m.price / 100, freeOver: m.freeOver === null ? null : m.freeOver / 100 })),
  });
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const [uploading, setUploading] = useState(false);
  const up = <K extends keyof Form>(k: K, v: Form[K]) => setF((x) => ({ ...x, [k]: v }));
  const ship = (i: number, patch: Partial<Ship>) => up("shippingMethods", f.shippingMethods.map((m, k) => (k === i ? { ...m, ...patch } : m)));

  const uploadLogo = async (file?: File) => {
    if (!file) return;
    setUploading(true);
    const body = new FormData();
    body.append("file", file);
    const res = await fetch("/api/admin/upload", { method: "POST", body });
    const data = await res.json();
    setUploading(false);
    if (!res.ok) return setMsg({ ok: false, text: data.error ?? "Upload failed" });
    up("logoImage", data.urls[0]);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    start(async () => {
      const r = await saveSettings({ ...f, logoImage: f.logoImage || null, shippingCountries: f.shippingCountries.map((c) => c.trim()).filter(Boolean) });
      setMsg({ ok: r.ok, text: r.message });
      if (r.ok) router.refresh();
    });
  };

  const text = (k: "name" | "tagline" | "logoText" | "email" | "phone" | "address" | "announcement", label: string, hint?: string) => (
    <div>
      <label className="label" htmlFor={`s-${k}`}>{label}</label>
      <input id={`s-${k}`} value={f[k]} onChange={(e) => up(k, e.target.value)} className="field" data-testid={`s-${k}`} />
      {hint && <p className="mt-1 text-xs text-mist">{hint}</p>}
    </div>
  );

  return (
    <form onSubmit={submit} noValidate>
      <div className="sticky top-0 z-10 -mx-4 flex items-center justify-between gap-4 border-b border-line bg-ink/85 px-4 py-3 backdrop-blur md:-mx-8 md:px-8">
        <p className={cn("text-sm", msg ? (msg.ok ? "text-emerald-300" : "text-red-300") : "text-smoke")} role="status" data-testid="settings-message">{msg?.text ?? "Changes apply to the live storefront when saved."}</p>
        <button disabled={pending} className="btn btn-primary btn-sm shrink-0" data-testid="save-settings">{pending ? <Loader2 className="size-4 animate-spin" /> : "Save settings"}</button>
      </div>

      <Section title="Brand" description="Name, logo and copy used across the site, emails, SEO and social cards.">
        <div className="grid gap-4 md:grid-cols-2">{text("name", "Store name")}{text("tagline", "Tagline")}</div>
        <div className="grid gap-4 md:grid-cols-2">
          {text("logoText", "Logo text", "Shown when no logo image is set.")}
          <div>
            <label className="label" htmlFor="s-logo">Logo image (optional)</label>
            <div className="flex gap-2">
              <input id="s-logo" value={f.logoImage} onChange={(e) => up("logoImage", e.target.value)} placeholder="Upload or paste URL" className="field !text-sm" />
              <label className="btn btn-ghost btn-sm cursor-pointer">{uploading ? <Loader2 className="size-4 animate-spin" /> : "Upload"}<input type="file" accept="image/png,image/webp,image/avif,image/jpeg" hidden onChange={(e) => void uploadLogo(e.target.files?.[0])} /></label>
            </div>
            <p className="mt-1 text-xs text-mist">Transparent PNG or WebP, roughly 280×72px.</p>
          </div>
        </div>
        <div>
          <label className="label" htmlFor="s-desc">Store description (SEO)</label>
          <textarea id="s-desc" rows={3} value={f.description} onChange={(e) => up("description", e.target.value)} className="field" />
        </div>
        {text("announcement", "Announcement bar", "Leave empty to hide the bar.")}
      </Section>

      <Section title="Colours" description="The whole storefront is themed from these four values.">
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {(["background", "foreground", "primary", "accent"] as const).map((k) => (
            <div key={k}>
              <label className="label" htmlFor={`c-${k}`}>{k}</label>
              <div className="flex items-center gap-2">
                <input type="color" value={f.colors[k]} onChange={(e) => up("colors", { ...f.colors, [k]: e.target.value })} className="size-11 shrink-0 cursor-pointer rounded-lg border border-line bg-transparent" aria-label={`${k} colour picker`} />
                <input id={`c-${k}`} value={f.colors[k]} onChange={(e) => up("colors", { ...f.colors, [k]: e.target.value })} className="field font-mono !text-sm" />
              </div>
            </div>
          ))}
        </div>
        <div className="flex h-16 overflow-hidden rounded-xl border border-line" aria-hidden>
          <div className="flex flex-1 items-center px-4 font-display text-xl" style={{ background: f.colors.background, color: f.colors.foreground }}>{f.logoText}</div>
          <div className="w-24" style={{ background: f.colors.primary }} />
          <div className="w-16" style={{ background: f.colors.accent }} />
        </div>
      </Section>

      <Section title="Contact" description="Shown in the footer, contact page and order confirmations.">
        <div className="grid gap-4 md:grid-cols-2">{text("email", "Email")}{text("phone", "Phone")}</div>
        {text("address", "Address")}
        <div className="grid gap-4 md:grid-cols-3">
          {(["instagram", "tiktok", "pinterest"] as const).map((k) => (
            <div key={k}><label className="label" htmlFor={`so-${k}`}>{k}</label><input id={`so-${k}`} value={f.social[k]} onChange={(e) => up("social", { ...f.social, [k]: e.target.value })} placeholder="https://…" className="field !text-sm" /></div>
          ))}
        </div>
      </Section>

      <Section title="Currency & tax" description="Prices in the catalogue are entered in this currency.">
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="label" htmlFor="s-currency">Currency</label>
            <select id="s-currency" value={f.currency} onChange={(e) => up("currency", e.target.value)} className="field">
              {CURRENCIES.map((c) => <option key={c.code} value={c.code}>{c.code} — {c.label}</option>)}
            </select>
            <p className="mt-1 text-xs text-mist">Changing currency does not convert existing prices.</p>
          </div>
          <div>
            <label className="label" htmlFor="s-locale">Number & date format (locale)</label>
            <input id="s-locale" value={f.locale} onChange={(e) => up("locale", e.target.value)} className="field font-mono" placeholder="en-GB" />
          </div>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="label" htmlFor="s-tax">Tax / VAT rate (%)</label>
            <input id="s-tax" type="number" min={0} max={50} step="0.1" value={f.taxRate} onChange={(e) => up("taxRate", Number(e.target.value))} className="field font-mono" />
          </div>
          <label className="flex items-center gap-3 self-end pb-3 text-sm"><input type="checkbox" checked={f.taxIncluded} onChange={(e) => up("taxIncluded", e.target.checked)} className="size-4 accent-[var(--brand-primary)]" /> Prices already include tax</label>
        </div>
      </Section>

      <Section title="Shipping" description={`Prices in ${f.currency}. Leave “free over” empty to never waive the fee.`}>
        {f.shippingMethods.map((m, i) => (
          <div key={i} className="grid gap-3 rounded-xl border border-line p-4 md:grid-cols-[7rem_1fr_1fr_7rem_7rem_auto]">
            <div><label className="label" htmlFor={`sh-id-${i}`}>Id</label><input id={`sh-id-${i}`} value={m.id} onChange={(e) => ship(i, { id: e.target.value })} className="field !h-10 font-mono !text-sm" /></div>
            <div><label className="label" htmlFor={`sh-l-${i}`}>Label</label><input id={`sh-l-${i}`} value={m.label} onChange={(e) => ship(i, { label: e.target.value })} className="field !h-10 !text-sm" /></div>
            <div><label className="label" htmlFor={`sh-d-${i}`}>Description</label><input id={`sh-d-${i}`} value={m.description} onChange={(e) => ship(i, { description: e.target.value })} className="field !h-10 !text-sm" /></div>
            <div><label className="label" htmlFor={`sh-p-${i}`}>Price</label><input id={`sh-p-${i}`} type="number" min={0} step="0.01" value={m.price} onChange={(e) => ship(i, { price: Number(e.target.value) })} className="field !h-10 font-mono !text-sm" data-testid={`ship-price-${i}`} /></div>
            <div><label className="label" htmlFor={`sh-f-${i}`}>Free over</label><input id={`sh-f-${i}`} type="number" min={0} step="0.01" value={m.freeOver ?? ""} onChange={(e) => ship(i, { freeOver: e.target.value === "" ? null : Number(e.target.value) })} className="field !h-10 font-mono !text-sm" /></div>
            <button type="button" onClick={() => up("shippingMethods", f.shippingMethods.filter((_, k) => k !== i))} disabled={f.shippingMethods.length === 1} aria-label={`Remove ${m.label}`} className="grid size-10 place-items-center self-end rounded-lg text-smoke hover:text-red-300 disabled:opacity-30"><Trash2 className="size-4" /></button>
          </div>
        ))}
        <button type="button" onClick={() => up("shippingMethods", [...f.shippingMethods, { id: `method-${f.shippingMethods.length + 1}`, label: "New method", description: "", price: 0, freeOver: null }])} className="btn btn-ghost btn-sm"><Plus className="size-3.5" /> Shipping method</button>
        <div>
          <label className="label" htmlFor="s-countries">Countries you ship to (one per line)</label>
          <textarea id="s-countries" rows={9} value={f.shippingCountries.join("\n")} onChange={(e) => up("shippingCountries", e.target.value.split("\n").map((c) => c.trimStart()).filter((c, i, a) => c || i === a.length - 1))} className="field !text-sm" />
        </div>
      </Section>

      <Section title="Payments" description="Card payments run through Stripe. Pay-on-delivery and bank-transfer orders are created as unpaid; mark them paid from the order page once you receive the money.">
        <label className="flex items-start gap-3 text-sm">
          <input type="checkbox" checked={f.paymentMethods.card} onChange={(e) => up("paymentMethods", { ...f.paymentMethods, card: e.target.checked })} className="mt-0.5 size-4 accent-[var(--brand-primary)]" />
          <span>Card (Stripe Checkout){!stripeConfigured && <span className="mt-1 block text-xs text-accent">STRIPE_SECRET_KEY is not set — card payment stays hidden from customers until you add it. See README → Payments.</span>}</span>
        </label>
        <label className="flex items-center gap-3 text-sm"><input type="checkbox" checked={f.paymentMethods.cod} onChange={(e) => up("paymentMethods", { ...f.paymentMethods, cod: e.target.checked })} className="size-4 accent-[var(--brand-primary)]" /> Pay on delivery</label>
        <label className="flex items-center gap-3 text-sm"><input type="checkbox" checked={f.paymentMethods.bankTransfer} onChange={(e) => up("paymentMethods", { ...f.paymentMethods, bankTransfer: e.target.checked })} className="size-4 accent-[var(--brand-primary)]" /> Bank transfer</label>
        <div>
          <label className="label" htmlFor="s-bank">Bank transfer instructions</label>
          <textarea id="s-bank" rows={3} value={f.bankTransferInstructions} onChange={(e) => up("bankTransferInstructions", e.target.value)} className="field !text-sm" />
        </div>
      </Section>
    </form>
  );
}
