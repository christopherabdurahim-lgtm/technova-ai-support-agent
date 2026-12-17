"use client";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { ArrowLeft, ArrowRight, ExternalLink, ImagePlus, Loader2, Plus, Trash2, X } from "lucide-react";
import { deleteProduct, saveProduct, type ProductInput } from "@/actions/admin/products";
import { slugify, cn } from "@/lib/utils";

type Opt = { id: number; name: string };
type Initial = {
  id?: string; name: string; slug: string; subtitle: string; description: string; details: string[]; materials: string; care: string;
  price: number; compareAtPrice: number | null; categoryId: number | null; collectionId: number | null;
  status: "active" | "draft" | "archived"; featured: boolean; isNew: boolean; images: string[];
  colors: { name: string; hex: string }[]; sizes: string[]; variants: { size: string; color: string; stock: number; sku: string }[];
};

const PRESETS: Record<string, string[]> = {
  "Apparel XS–XL": ["XS", "S", "M", "L", "XL"],
  "Tailoring 46–52": ["46", "48", "50", "52"],
  "Shoes 40–45": ["40", "41", "42", "43", "44", "45"],
  "One size": ["One size"],
};

export function ProductForm({ initial, categories, collections, currency }: { initial: Initial; categories: Opt[]; collections: Opt[]; currency: string }) {
  const router = useRouter();
  const [f, setF] = useState(initial);
  const [slugTouched, setSlugTouched] = useState(Boolean(initial.id));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const [uploading, setUploading] = useState(false);
  const [newSize, setNewSize] = useState("");
  const [newUrl, setNewUrl] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const up = <K extends keyof Initial>(k: K, v: Initial[K]) => setF((x) => ({ ...x, [k]: v }));
  const stock = (size: string, color: string) => f.variants.find((v) => v.size === size && v.color === color)?.stock ?? 0;
  const setStock = (size: string, color: string, n: number) =>
    setF((x) => {
      const others = x.variants.filter((v) => !(v.size === size && v.color === color));
      const cur = x.variants.find((v) => v.size === size && v.color === color);
      return { ...x, variants: [...others, { size, color, stock: Math.max(0, n), sku: cur?.sku ?? "" }] };
    });

  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    setUploading(true);
    const body = new FormData();
    [...files].forEach((file) => body.append("file", file));
    const res = await fetch("/api/admin/upload", { method: "POST", body });
    const data = await res.json();
    setUploading(false);
    if (!res.ok) return setMsg({ ok: false, text: data.error ?? "Upload failed" });
    up("images", [...f.images, ...data.urls]);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    start(async () => {
      const payload: ProductInput = { ...f, id: f.id, compareAtPrice: f.compareAtPrice || null, details: f.details.filter(Boolean) };
      const res = await saveProduct(payload);
      if (!res.ok) { setErrors(res.errors ?? {}); setMsg({ ok: false, text: res.message }); window.scrollTo({ top: 0, behavior: "smooth" }); return; }
      setErrors({});
      setMsg({ ok: true, text: res.message });
      if (!f.id) router.replace(`/admin/products/${res.id}?created=1`);
      else router.refresh();
    });
  };

  const err = (k: string) => errors[k] && <p className="mt-1 text-xs text-red-300">{errors[k]}</p>;

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link href="/admin/products" className="inline-flex items-center gap-2 text-sm text-smoke hover:text-bone"><ArrowLeft className="size-4" /> Products</Link>
          <h1 className="mt-2 font-display text-4xl md:text-5xl">{f.id ? f.name || "Edit product" : "New product"}</h1>
        </div>
        <div className="flex gap-2">
          {f.id && f.status === "active" && <Link href={`/product/${f.slug}`} target="_blank" className="btn btn-ghost btn-sm"><ExternalLink className="size-4" /> View</Link>}
          <button disabled={pending} className="btn btn-primary btn-sm" data-testid="save-product">{pending ? <Loader2 className="size-4 animate-spin" /> : "Save product"}</button>
        </div>
      </div>
      {msg && <p className={cn("rounded-xl px-4 py-3 text-sm", msg.ok ? "bg-emerald-400/10 text-emerald-200" : "bg-red-500/10 text-red-200")} role="status" data-testid="product-form-message">{msg.text}</p>}

      <div className="grid gap-4 xl:grid-cols-[1fr_22rem]">
        <div className="space-y-4">
          <section className="space-y-4 rounded-2xl border border-line p-5">
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="label" htmlFor="p-name">Name</label>
                <input id="p-name" value={f.name} onChange={(e) => { up("name", e.target.value); if (!slugTouched) up("slug", slugify(e.target.value)); }} className="field" aria-invalid={!!errors.name} data-testid="p-name" />
                {err("name")}
              </div>
              <div>
                <label className="label" htmlFor="p-slug">URL slug</label>
                <input id="p-slug" value={f.slug} onChange={(e) => { setSlugTouched(true); up("slug", e.target.value); }} className="field font-mono !text-sm" aria-invalid={!!errors.slug} />
                {err("slug")}
              </div>
            </div>
            <div><label className="label" htmlFor="p-sub">Subtitle</label><input id="p-sub" value={f.subtitle} onChange={(e) => up("subtitle", e.target.value)} className="field" /></div>
            <div><label className="label" htmlFor="p-desc">Description</label><textarea id="p-desc" rows={5} value={f.description} onChange={(e) => up("description", e.target.value)} className="field" /></div>
            <div><label className="label" htmlFor="p-details">Details (one per line)</label><textarea id="p-details" rows={4} value={f.details.join("\n")} onChange={(e) => up("details", e.target.value.split("\n"))} className="field" /></div>
            <div className="grid gap-4 md:grid-cols-2">
              <div><label className="label" htmlFor="p-mat">Materials</label><textarea id="p-mat" rows={2} value={f.materials} onChange={(e) => up("materials", e.target.value)} className="field !min-h-0" /></div>
              <div><label className="label" htmlFor="p-care">Care</label><textarea id="p-care" rows={2} value={f.care} onChange={(e) => up("care", e.target.value)} className="field !min-h-0" /></div>
            </div>
          </section>

          <section className="rounded-2xl border border-line p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-medium">Images</h2>
              <span className="text-xs text-mist">First image is the cover. JPEG/PNG/WebP, max 8 MB.</span>
            </div>
            <div className="grid grid-cols-3 gap-3 md:grid-cols-5">
              {f.images.map((src, i) => (
                <div key={src + i} className="group relative aspect-[4/5] overflow-hidden rounded-xl border border-line bg-panel">
                  <Image src={src} alt="" fill sizes="160px" className="object-cover" unoptimized={!src.startsWith("/")} />
                  {i === 0 && <span className="absolute left-2 top-2 rounded-full bg-ink/70 px-2 py-0.5 text-[0.6rem]">Cover</span>}
                  <div className="absolute inset-x-1 bottom-1 flex justify-between opacity-0 transition group-hover:opacity-100 group-focus-within:opacity-100">
                    <button type="button" aria-label="Move left" disabled={i === 0} onClick={() => { const a = [...f.images]; [a[i - 1], a[i]] = [a[i], a[i - 1]]; up("images", a); }} className="grid size-7 place-items-center rounded-full bg-ink/80 disabled:opacity-30"><ArrowLeft className="size-3" /></button>
                    <button type="button" aria-label="Remove image" onClick={() => up("images", f.images.filter((_, k) => k !== i))} className="grid size-7 place-items-center rounded-full bg-red-500/80"><X className="size-3" /></button>
                    <button type="button" aria-label="Move right" disabled={i === f.images.length - 1} onClick={() => { const a = [...f.images]; [a[i + 1], a[i]] = [a[i], a[i + 1]]; up("images", a); }} className="grid size-7 place-items-center rounded-full bg-ink/80 disabled:opacity-30"><ArrowRight className="size-3" /></button>
                  </div>
                </div>
              ))}
              <button type="button" onClick={() => fileRef.current?.click()} className="grid aspect-[4/5] place-items-center rounded-xl border border-dashed border-line text-smoke transition hover:border-bone hover:text-bone">
                {uploading ? <Loader2 className="size-5 animate-spin" /> : <span className="flex flex-col items-center gap-2 text-xs"><ImagePlus className="size-5" />Upload</span>}
              </button>
              <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple hidden onChange={(e) => { void upload(e.target.files); e.target.value = ""; }} />
            </div>
            <div className="mt-3 flex gap-2">
              <input value={newUrl} onChange={(e) => setNewUrl(e.target.value)} placeholder="…or paste an image URL (https://…)" className="field !h-10 !text-sm" data-testid="p-image-url" />
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => { if (newUrl.trim()) { up("images", [...f.images, newUrl.trim()]); setNewUrl(""); } }}>Add</button>
            </div>
            {err("images")}
          </section>

          <section className="rounded-2xl border border-line p-5">
            <h2 className="mb-4 text-sm font-medium">Options & inventory</h2>
            <div className="grid gap-6 md:grid-cols-2">
              <div>
                <p className="label">Colours</p>
                <div className="space-y-2">
                  {f.colors.map((c, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <input type="color" value={c.hex} onChange={(e) => up("colors", f.colors.map((x, k) => (k === i ? { ...x, hex: e.target.value } : x)))} className="size-10 shrink-0 cursor-pointer rounded-lg border border-line bg-transparent" aria-label="Colour swatch" />
                      <input value={c.name} onChange={(e) => {
                        const old = c.name, name = e.target.value;
                        setF((x) => ({ ...x, colors: x.colors.map((y, k) => (k === i ? { ...y, name } : y)), variants: x.variants.map((v) => (v.color === old ? { ...v, color: name } : v)) }));
                      }} className="field !h-10 !text-sm" placeholder="Colour name" aria-label="Colour name" />
                      <button type="button" onClick={() => up("colors", f.colors.filter((_, k) => k !== i))} aria-label="Remove colour" className="grid size-10 shrink-0 place-items-center rounded-lg text-smoke hover:text-red-300"><Trash2 className="size-4" /></button>
                    </div>
                  ))}
                  <button type="button" onClick={() => up("colors", [...f.colors, { name: `Colour ${f.colors.length + 1}`, hex: "#0d0d0f" }])} className="btn btn-ghost btn-sm"><Plus className="size-3.5" /> Colour</button>
                </div>
                {err("colors")}
              </div>
              <div>
                <p className="label">Sizes</p>
                <div className="flex flex-wrap gap-2">
                  {f.sizes.map((s) => (
                    <span key={s} className="chip !h-8 !pr-1.5">{s}<button type="button" aria-label={`Remove size ${s}`} onClick={() => up("sizes", f.sizes.filter((x) => x !== s))} className="grid size-5 place-items-center rounded-full hover:bg-bone/10"><X className="size-3" /></button></span>
                  ))}
                </div>
                <div className="mt-3 flex gap-2">
                  <input value={newSize} onChange={(e) => setNewSize(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); if (newSize.trim() && !f.sizes.includes(newSize.trim())) up("sizes", [...f.sizes, newSize.trim()]); setNewSize(""); } }} placeholder="Add size + Enter" className="field !h-9 !text-sm" aria-label="New size" />
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {Object.entries(PRESETS).map(([k, v]) => <button key={k} type="button" onClick={() => up("sizes", v)} className="rounded-full border border-line px-2.5 py-1 text-[0.65rem] text-smoke hover:text-bone">{k}</button>)}
                </div>
                {err("sizes")}
              </div>
            </div>
            {f.colors.length > 0 && f.sizes.length > 0 && (
              <div className="mt-6 overflow-x-auto">
                <p className="label">Stock per variant</p>
                <table className="table">
                  <thead><tr><th>Colour \ Size</th>{f.sizes.map((s) => <th key={s} className="text-center">{s}</th>)}<th className="text-right">Total</th></tr></thead>
                  <tbody>
                    {f.colors.map((c) => (
                      <tr key={c.name}>
                        <td className="whitespace-nowrap"><span className="mr-2 inline-block size-3 rounded-full align-middle ring-1 ring-bone/20" style={{ background: c.hex }} />{c.name}</td>
                        {f.sizes.map((s) => (
                          <td key={s} className="text-center">
                            <input type="number" min={0} value={stock(s, c.name)} onChange={(e) => setStock(s, c.name, Number(e.target.value) || 0)} className="field !h-9 !w-16 !px-2 text-center !text-sm" aria-label={`Stock ${c.name} ${s}`} data-testid={`stock-${c.name}-${s}`} />
                          </td>
                        ))}
                        <td className="text-right font-mono">{f.sizes.reduce((a, s) => a + stock(s, c.name), 0)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {err("variants")}
              </div>
            )}
          </section>
        </div>

        <div className="space-y-4">
          <section className="space-y-4 rounded-2xl border border-line p-5">
            <div>
              <label className="label" htmlFor="p-status">Status</label>
              <select id="p-status" value={f.status} onChange={(e) => up("status", e.target.value as Initial["status"])} className="field">
                <option value="active">Active — visible in store</option>
                <option value="draft">Draft — hidden</option>
                <option value="archived">Archived — hidden</option>
              </select>
            </div>
            <label className="flex items-center gap-3 text-sm"><input type="checkbox" checked={f.featured} onChange={(e) => up("featured", e.target.checked)} className="size-4 accent-[var(--brand-primary)]" />Featured on homepage</label>
            <label className="flex items-center gap-3 text-sm"><input type="checkbox" checked={f.isNew} onChange={(e) => up("isNew", e.target.checked)} className="size-4 accent-[var(--brand-primary)]" />Mark as new arrival</label>
          </section>
          <section className="space-y-4 rounded-2xl border border-line p-5">
            <div>
              <label className="label" htmlFor="p-price">Price ({currency})</label>
              <input id="p-price" type="number" min={0} step="0.01" value={f.price} onChange={(e) => up("price", Number(e.target.value))} className="field font-mono" aria-invalid={!!errors.price} data-testid="p-price" />
              {err("price")}
            </div>
            <div>
              <label className="label" htmlFor="p-compare">Compare-at price (optional)</label>
              <input id="p-compare" type="number" min={0} step="0.01" value={f.compareAtPrice ?? ""} onChange={(e) => up("compareAtPrice", e.target.value ? Number(e.target.value) : null)} className="field font-mono" />
              <p className="mt-1 text-xs text-mist">Shown struck-through when higher than the price.</p>
            </div>
          </section>
          <section className="space-y-4 rounded-2xl border border-line p-5">
            <div>
              <label className="label" htmlFor="p-cat">Category</label>
              <select id="p-cat" value={f.categoryId ?? ""} onChange={(e) => up("categoryId", e.target.value ? Number(e.target.value) : null)} className="field" data-testid="p-category">
                <option value="">— None —</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="p-col">Collection</label>
              <select id="p-col" value={f.collectionId ?? ""} onChange={(e) => up("collectionId", e.target.value ? Number(e.target.value) : null)} className="field">
                <option value="">— None —</option>
                {collections.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
          </section>
          {f.id && (
            <section className="rounded-2xl border border-red-400/20 p-5">
              <h2 className="text-sm font-medium text-red-200">Danger zone</h2>
              <p className="mt-2 text-xs text-smoke">Products with order history are archived instead of deleted, so past orders stay intact.</p>
              <button type="button" className="btn btn-sm mt-4 border border-red-400/40 text-red-200 hover:bg-red-500/10" data-testid="delete-product"
                onClick={() => { if (confirm(`Delete “${f.name}”? This cannot be undone.`)) start(() => deleteProduct(f.id!)); }}>
                <Trash2 className="size-3.5" /> Delete product
              </button>
            </section>
          )}
        </div>
      </div>
    </form>
  );
}
