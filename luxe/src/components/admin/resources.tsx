"use client";
import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { api, Btn, Drawer, Field, inputCls, Notice, PageTitle, Table, useCollection, uzs } from "./ui";
import { cn } from "@/lib/format";
import type { Brand, Campaign, Category, I18nText, Inquiry, Order, OrderStatus, Product, Review, StoreBranch, Subscriber } from "@/lib/types";

const STATUSES: OrderStatus[] = ["new", "confirmed", "processing", "shipped", "delivered", "cancelled"];
const statusCls: Record<string, string> = { new: "text-gold", confirmed: "text-sky-300", processing: "text-amber-300", shipped: "text-violet-300", delivered: "text-emerald-300", cancelled: "text-red-300" };
const fmtDate = (s: string) => new Date(s).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });

function I18nInputs({ value, onChange, area = false }: { value: I18nText; onChange(v: I18nText): void; area?: boolean }) {
  return (
    <div className="grid gap-2">
      {(["en", "ru", "uz"] as const).map((l) => (
        <div key={l} className="flex items-start gap-2">
          <span className="mt-2.5 w-6 text-[10px] text-ivory/40 uppercase">{l}</span>
          {area ? <textarea rows={2} className={inputCls} value={value[l]} onChange={(e) => onChange({ ...value, [l]: e.target.value })} /> : <input className={inputCls} value={value[l]} onChange={(e) => onChange({ ...value, [l]: e.target.value })} />}
        </div>
      ))}
    </div>
  );
}

// ───────────────────────────── Orders ─────────────────────────────
export function OrdersAdmin() {
  const { items, reload, error } = useCollection<Order>("orders");
  const sp = useSearchParams();
  const [sel, setSel] = useState<string | null>(sp.get("id"));
  const [filter, setFilter] = useState("all");
  const [q, setQ] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const list = (items ?? []).filter((o) => (filter === "all" || o.status === filter) && (!q || `${o.number} ${o.customer.name} ${o.customer.phone}`.toLowerCase().includes(q.toLowerCase()))).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const order = items?.find((o) => o.id === sel);
  const update = async (patch: Partial<Order>) => {
    setMsg(null);
    try {
      await api(`orders/${order!.id}`, { method: "PATCH", json: patch });
      reload();
    } catch (e) {
      setMsg((e as Error).message);
    }
  };
  return (
    <>
      <PageTitle title="Orders">
        <input placeholder="Search number, name, phone" value={q} onChange={(e) => setQ(e.target.value)} className={cn(inputCls, "!w-64")} />
        <select value={filter} onChange={(e) => setFilter(e.target.value)} className={cn(inputCls, "!w-40")}>
          <option value="all">All statuses</option>
          {STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
      </PageTitle>
      <Notice msg={error} />
      <Table head={["Number", "Date", "Customer", "Items", "Total", "Payment", "Status"]}>
        {list.map((o) => (
          <tr key={o.id} className="cursor-pointer hover:bg-ivory/[0.03]" onClick={() => setSel(o.id)}>
            <td className="px-4 py-3 font-medium">{o.number}</td>
            <td className="px-4 py-3 text-ivory/60">{fmtDate(o.createdAt)}</td>
            <td className="px-4 py-3">{o.customer.name}<br /><span className="text-xs text-ivory/50">{o.customer.phone}</span></td>
            <td className="px-4 py-3">{o.items.reduce((n, i) => n + i.qty, 0)}</td>
            <td className="px-4 py-3 tabular-nums">{uzs(o.total)}</td>
            <td className="px-4 py-3 text-xs">{o.paymentMethod}<br /><span className="text-ivory/50">{o.paymentStatus}</span></td>
            <td className={cn("px-4 py-3 capitalize", statusCls[o.status])}>{o.status}</td>
          </tr>
        ))}
        {items && list.length === 0 && <tr><td colSpan={7} className="px-4 py-8 text-center text-ivory/40">No orders.</td></tr>}
      </Table>
      <Drawer open={!!order} onClose={() => setSel(null)} title={order?.number ?? ""}>
        {order && (
          <div className="space-y-6 text-sm">
            <Notice msg={msg} />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Status">
                <select className={inputCls} value={order.status} onChange={(e) => update({ status: e.target.value as OrderStatus })} data-testid="admin-order-status">
                  {STATUSES.map((s) => <option key={s}>{s}</option>)}
                </select>
              </Field>
              <Field label={`Payment (${order.paymentMethod})`}>
                {["cash", "card_on_delivery"].includes(order.paymentMethod) ? (
                  <select className={inputCls} value={order.paymentStatus} onChange={(e) => update({ paymentStatus: e.target.value as Order["paymentStatus"] })}>
                    {["unpaid", "paid", "refunded"].map((s) => <option key={s}>{s}</option>)}
                  </select>
                ) : (
                  <p className="py-2">{order.paymentStatus} <span className="text-xs text-ivory/40">— set only by verified provider callbacks</span></p>
                )}
              </Field>
            </div>
            <div className="rounded border border-ivory/10 p-4">
              <p className="mb-2 text-[10px] tracking-[0.18em] text-ivory/50 uppercase">Customer</p>
              <p>{order.customer.name} · <a className="text-gold" href={`tel:${order.customer.phone}`}>{order.customer.phone}</a> {order.customer.email && `· ${order.customer.email}`}</p>
              <p className="mt-1 text-ivory/70">{order.delivery === "pickup" ? `Pickup: ${order.address.street}` : `${order.address.region}, ${order.address.city}, ${order.address.street}`}</p>
              {order.address.notes && <p className="mt-1 text-ivory/50">“{order.address.notes}”</p>}
            </div>
            <ul className="divide-y divide-ivory/10 rounded border border-ivory/10">
              {order.items.map((i, k) => (
                <li key={k} className="flex justify-between gap-4 p-3"><span>{i.brand} {i.name}{i.ml ? ` · ${i.ml}ml` : ""} × {i.qty}{i.meta?.recipient ? ` (for ${i.meta.recipient})` : ""}</span><span className="tabular-nums">{uzs(i.unitPrice * i.qty)}</span></li>
              ))}
              <li className="flex justify-between p-3 text-ivory/60"><span>Subtotal / discount / delivery</span><span>{uzs(order.subtotal)} / −{uzs(order.discount)} / {uzs(order.deliveryFee)}</span></li>
              <li className="flex justify-between p-3 font-medium"><span>Total</span><span>{uzs(order.total)}</span></li>
            </ul>
            <div>
              <p className="mb-2 text-[10px] tracking-[0.18em] text-ivory/50 uppercase">History</p>
              <ol className="space-y-1 text-xs text-ivory/60">{order.history.map((h, i) => <li key={i}>{fmtDate(h.at)} — <span className="capitalize">{h.status}</span>{h.note ? ` · ${h.note}` : ""}</li>)}</ol>
            </div>
          </div>
        )}
      </Drawer>
    </>
  );
}

// ───────────────────────────── Products ─────────────────────────────
const emptyProduct = (): Partial<Product> => ({
  name: "", brandId: "", concentration: "EDP", gender: "unisex", segment: "niche", families: ["woody"], collections: [], variants: [{ ml: 100, price: 0, stock: 0, sku: "" }],
  notes: { top: [], heart: [], base: [] }, longevity: 3, sillage: 3, occasions: ["day"], description: { en: "", ru: "", uz: "" }, images: [],
  bottle: { shape: "tall", glass: "#e9dcc4", liquid: "#c99a4a", cap: "facet", capColor: "#c8a86b", capMetal: true }, active: true, demoPrice: false,
});

export function ProductsAdmin() {
  const { items, reload, error } = useCollection<Product>("products");
  const { items: brands } = useCollection<Brand>("brands");
  const { items: cats } = useCollection<Category>("categories");
  const [edit, setEdit] = useState<Partial<Product> | null>(null);
  const [q, setQ] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const list = (items ?? []).filter((p) => !q || `${p.name} ${p.brandId}`.toLowerCase().includes(q.toLowerCase()));
  const set = <K extends keyof Product>(k: K, v: Product[K]) => setEdit((e) => ({ ...e!, [k]: v }));
  const csv = (a?: string[]) => (a ?? []).join(", ");
  const parse = (s: string) => s.split(",").map((x) => x.trim()).filter(Boolean);

  const save = async () => {
    setBusy(true);
    setMsg(null);
    try {
      await api("products", { method: "POST", json: edit });
      setEdit(null);
      reload();
    } catch (e) {
      setMsg((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const remove = async (p: Product) => {
    if (!confirm(`Delete ${p.name}? This cannot be undone.`)) return;
    try {
      await api(`products/${p.id}`, { method: "DELETE" });
      reload();
    } catch (e) {
      alert((e as Error).message);
    }
  };
  const upload = async (file: File) => {
    const fd = new FormData();
    fd.append("file", file);
    const r = await fetch("/api/admin/upload", { method: "POST", body: fd });
    const d = await r.json();
    if (!r.ok) return setMsg(d.error);
    setEdit((e) => ({ ...e!, images: [...(e!.images ?? []), d.url] }));
  };

  return (
    <>
      <PageTitle title="Products">
        <input placeholder="Search" value={q} onChange={(e) => setQ(e.target.value)} className={cn(inputCls, "!w-56")} />
        <Btn onClick={() => { setMsg(null); setEdit(emptyProduct()); }} data-testid="admin-new-product">+ New perfume</Btn>
      </PageTitle>
      <Notice msg={error} />
      <Table head={["", "Perfume", "Brand", "Category", "Sizes / prices", "Stock", "Status", ""]}>
        {list.map((p) => (
          <tr key={p.id} className="hover:bg-ivory/[0.03]">
            <td className="px-4 py-2"><div className="relative h-12 w-10 bg-ivory/5">{p.images[0] && <Image src={p.images[0]} alt="" fill sizes="40px" className="object-contain" />}</div></td>
            <td className="px-4 py-2 font-medium">{p.name}<br /><span className="text-xs text-ivory/40">{p.concentration} · {p.slug}</span></td>
            <td className="px-4 py-2">{brands?.find((b) => b.id === p.brandId)?.name}</td>
            <td className="px-4 py-2 text-xs text-ivory/60">{p.gender} · {p.segment}<br />{p.collections.join(", ")}</td>
            <td className="px-4 py-2 text-xs tabular-nums">{p.variants.map((v) => <div key={v.ml}>{v.ml}ml — {uzs(v.price)}</div>)}{p.demoPrice && <span className="text-[10px] text-gold">demo price</span>}</td>
            <td className="px-4 py-2 tabular-nums">{p.variants.reduce((n, v) => n + v.stock, 0)}</td>
            <td className="px-4 py-2">{p.active ? <span className="text-emerald-300">Active</span> : <span className="text-ivory/40">Hidden</span>}</td>
            <td className="px-4 py-2 text-right whitespace-nowrap"><Btn variant="ghost" onClick={() => { setMsg(null); setEdit(structuredClone(p)); }}>Edit</Btn> <Btn variant="danger" onClick={() => remove(p)}>Delete</Btn></td>
          </tr>
        ))}
      </Table>

      <Drawer open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? `Edit — ${edit.name}` : "New perfume"}>
        {edit && (
          <div className="space-y-5">
            <Notice msg={msg} />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Name"><input className={inputCls} value={edit.name} onChange={(e) => set("name", e.target.value)} data-testid="p-name" /></Field>
              <Field label="Brand">
                <select className={inputCls} value={edit.brandId} onChange={(e) => set("brandId", e.target.value)} data-testid="p-brand">
                  <option value="">—</option>
                  {brands?.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                </select>
              </Field>
              <Field label="Concentration"><select className={inputCls} value={edit.concentration} onChange={(e) => set("concentration", e.target.value as Product["concentration"])}>{["EDT", "EDP", "Parfum", "Extrait"].map((x) => <option key={x}>{x}</option>)}</select></Field>
              <Field label="Gender"><select className={inputCls} value={edit.gender} onChange={(e) => set("gender", e.target.value as Product["gender"])}>{["men", "women", "unisex"].map((x) => <option key={x}>{x}</option>)}</select></Field>
              <Field label="Segment"><select className={inputCls} value={edit.segment} onChange={(e) => set("segment", e.target.value as Product["segment"])}>{["designer", "niche", "arabic"].map((x) => <option key={x}>{x}</option>)}</select></Field>
              <Field label="Families (comma separated)"><input className={inputCls} value={csv(edit.families)} onChange={(e) => set("families", parse(e.target.value) as Product["families"])} placeholder="fresh, woody, floral, spicy, sweet, oriental" /></Field>
            </div>
            <Field label="Collections">
              <div className="flex flex-wrap gap-2">
                {cats?.filter((c) => c.kind === "collection").map((c) => {
                  const on = edit.collections?.includes(c.slug);
                  return <button type="button" key={c.slug} onClick={() => set("collections", on ? edit.collections!.filter((x) => x !== c.slug) : [...(edit.collections ?? []), c.slug])} className={cn("rounded border px-3 py-1 text-xs", on ? "border-gold text-gold" : "border-ivory/20 text-ivory/60")}>{c.name.en}</button>;
                })}
              </div>
            </Field>
            <Field label="Sizes, prices (UZS) & stock">
              <div className="space-y-2">
                {edit.variants?.map((v, i) => (
                  <div key={i} className="grid grid-cols-[1fr_2fr_1fr_1.5fr_auto] gap-2">
                    <input type="number" className={inputCls} value={v.ml} onChange={(e) => set("variants", edit.variants!.map((x, j) => (j === i ? { ...x, ml: +e.target.value } : x)))} aria-label="ml" />
                    <input type="number" className={inputCls} value={v.price} onChange={(e) => set("variants", edit.variants!.map((x, j) => (j === i ? { ...x, price: +e.target.value } : x)))} aria-label="price" data-testid={`p-price-${i}`} />
                    <input type="number" className={inputCls} value={v.stock} onChange={(e) => set("variants", edit.variants!.map((x, j) => (j === i ? { ...x, stock: +e.target.value } : x)))} aria-label="stock" />
                    <input className={inputCls} value={v.sku} onChange={(e) => set("variants", edit.variants!.map((x, j) => (j === i ? { ...x, sku: e.target.value } : x)))} aria-label="sku" placeholder="SKU" />
                    <button type="button" className="text-ivory/40 hover:text-red-300" onClick={() => set("variants", edit.variants!.filter((_, j) => j !== i))}>✕</button>
                  </div>
                ))}
                <Btn variant="ghost" type="button" onClick={() => set("variants", [...(edit.variants ?? []), { ml: 50, price: 0, stock: 0, sku: "" }])}>+ size</Btn>
              </div>
              <label className="mt-3 flex items-center gap-2 text-xs text-ivory/60"><input type="checkbox" checked={!!edit.demoPrice} onChange={(e) => set("demoPrice", e.target.checked)} /> Price is placeholder (shows “demo price” label)</label>
            </Field>
            <div className="grid gap-4 sm:grid-cols-3">
              {(["top", "heart", "base"] as const).map((k) => (
                <Field key={k} label={`${k} notes`}><textarea rows={3} className={inputCls} value={csv(edit.notes?.[k])} onChange={(e) => set("notes", { ...edit.notes!, [k]: parse(e.target.value) })} /></Field>
              ))}
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Longevity 1–5"><input type="number" min={1} max={5} className={inputCls} value={edit.longevity} onChange={(e) => set("longevity", +e.target.value)} /></Field>
              <Field label="Sillage 1–5"><input type="number" min={1} max={5} className={inputCls} value={edit.sillage} onChange={(e) => set("sillage", +e.target.value)} /></Field>
              <Field label="Occasions"><input className={inputCls} value={csv(edit.occasions)} onChange={(e) => set("occasions", parse(e.target.value) as Product["occasions"])} placeholder="day, evening, office, special" /></Field>
            </div>
            <Field label="Description"><I18nInputs area value={edit.description!} onChange={(v) => set("description", v)} /></Field>
            <Field label="Images">
              <div className="flex flex-wrap gap-2">
                {edit.images?.map((src, i) => (
                  <div key={src} className="relative h-24 w-20 rounded bg-ivory/5">
                    <Image src={src} alt="" fill sizes="80px" className="object-contain" />
                    <button type="button" onClick={() => set("images", edit.images!.filter((_, j) => j !== i))} className="absolute -top-2 -right-2 h-5 w-5 rounded-full bg-ink text-xs text-red-300">✕</button>
                  </div>
                ))}
                <label className="grid h-24 w-20 cursor-pointer place-items-center rounded border border-dashed border-ivory/25 text-xs text-ivory/50 hover:border-gold">
                  Upload
                  <input type="file" accept="image/png,image/jpeg,image/webp,image/avif" className="hidden" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
                </label>
              </div>
            </Field>
            <Field label="3D bottle (viewer & renders)">
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                <select className={inputCls} value={edit.bottle?.shape} onChange={(e) => set("bottle", { ...edit.bottle!, shape: e.target.value as Product["bottle"]["shape"] })}>{["tall", "square", "round", "flask", "pillar", "octagon"].map((x) => <option key={x}>{x}</option>)}</select>
                <select className={inputCls} value={edit.bottle?.cap} onChange={(e) => set("bottle", { ...edit.bottle!, cap: e.target.value as Product["bottle"]["cap"] })}>{["cube", "cylinder", "sphere", "facet", "tall"].map((x) => <option key={x}>{x}</option>)}</select>
                <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={edit.bottle?.capMetal} onChange={(e) => set("bottle", { ...edit.bottle!, capMetal: e.target.checked })} /> Metal cap</label>
                {(["glass", "liquid", "capColor"] as const).map((k) => (
                  <label key={k} className="flex items-center gap-2 text-xs text-ivory/60"><input type="color" value={edit.bottle?.[k]} onChange={(e) => set("bottle", { ...edit.bottle!, [k]: e.target.value })} /> {k}</label>
                ))}
              </div>
            </Field>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={edit.active} onChange={(e) => set("active", e.target.checked)} /> Visible in store</label>
            <div className="flex gap-3 border-t border-ivory/10 pt-5"><Btn onClick={save} disabled={busy} data-testid="p-save">Save</Btn><Btn variant="ghost" onClick={() => setEdit(null)}>Cancel</Btn></div>
          </div>
        )}
      </Drawer>
    </>
  );
}

// ───────────────────────────── Inventory ─────────────────────────────
export function InventoryAdmin() {
  const { items, reload, setItems } = useCollection<Product>("products");
  const [dirty, setDirty] = useState<Set<string>>(new Set());
  const [msg, setMsg] = useState<string | null>(null);
  const change = (pid: string, ml: number, k: "price" | "stock", v: number) => {
    setItems((list) => list!.map((p) => (p.id === pid ? { ...p, variants: p.variants.map((x) => (x.ml === ml ? { ...x, [k]: v } : x)) } : p)));
    setDirty((d) => new Set(d).add(pid));
  };
  const saveAll = async () => {
    setMsg(null);
    try {
      for (const id of dirty) await api(`products/${id}`, { method: "PATCH", json: { variants: items!.find((p) => p.id === id)!.variants } });
      setDirty(new Set());
      setMsg(`Saved ${dirty.size} product(s).`);
      reload();
    } catch (e) {
      setMsg((e as Error).message);
    }
  };
  return (
    <>
      <PageTitle title="Inventory & prices"><Btn onClick={saveAll} disabled={!dirty.size}>Save changes ({dirty.size})</Btn></PageTitle>
      {msg && <Notice msg={msg} kind="ok" />}
      <Table head={["Perfume", "Size", "SKU", "Price (UZS)", "Stock"]}>
        {(items ?? []).flatMap((p) =>
          p.variants.map((v, i) => (
            <tr key={v.sku + i} className={cn(dirty.has(p.id) && "bg-gold/[0.04]")}>
              <td className="px-4 py-2">{i === 0 ? p.name : ""}</td>
              <td className="px-4 py-2">{v.ml} ml</td>
              <td className="px-4 py-2 text-xs text-ivory/50">{v.sku}</td>
              <td className="px-4 py-2"><input type="number" step={10000} className={cn(inputCls, "!w-36")} value={v.price} onChange={(e) => change(p.id, v.ml, "price", +e.target.value)} /></td>
              <td className="px-4 py-2"><input type="number" className={cn(inputCls, "!w-24", v.stock <= 3 && "!border-gold/60")} value={v.stock} onChange={(e) => change(p.id, v.ml, "stock", +e.target.value)} /></td>
            </tr>
          )),
        )}
      </Table>
    </>
  );
}

// ───────────────────────────── Generic simple resources ─────────────────────────────
function SimpleResource<T extends { id: string }>({ title, collection, columns, empty, form }: { title: string; collection: string; columns: [string, (x: T) => React.ReactNode][]; empty: () => Partial<T>; form: (v: Partial<T>, set: (v: Partial<T>) => void) => React.ReactNode }) {
  const { items, reload, error } = useCollection<T>(collection);
  const [edit, setEdit] = useState<Partial<T> | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const save = async () => {
    setMsg(null);
    try {
      await api(collection, { method: "POST", json: edit });
      setEdit(null);
      reload();
    } catch (e) {
      setMsg((e as Error).message);
    }
  };
  const remove = async (x: T) => {
    if (!confirm("Delete this record?")) return;
    try {
      await api(`${collection}/${x.id}`, { method: "DELETE" });
      reload();
    } catch (e) {
      alert((e as Error).message);
    }
  };
  return (
    <>
      <PageTitle title={title}><Btn onClick={() => { setMsg(null); setEdit(empty()); }}>+ New</Btn></PageTitle>
      <Notice msg={error} />
      <Table head={[...columns.map((c) => c[0]), ""]}>
        {(items ?? []).map((x) => (
          <tr key={x.id} className="hover:bg-ivory/[0.03]">
            {columns.map(([k, fn]) => <td key={k} className="px-4 py-3">{fn(x)}</td>)}
            <td className="px-4 py-3 text-right whitespace-nowrap"><Btn variant="ghost" onClick={() => { setMsg(null); setEdit(structuredClone(x)); }}>Edit</Btn> <Btn variant="danger" onClick={() => remove(x)}>Delete</Btn></td>
          </tr>
        ))}
      </Table>
      <Drawer open={!!edit} onClose={() => setEdit(null)} title={title}>
        {edit && (
          <div className="space-y-5">
            <Notice msg={msg} />
            {form(edit, setEdit)}
            <div className="flex gap-3 border-t border-ivory/10 pt-5"><Btn onClick={save}>Save</Btn><Btn variant="ghost" onClick={() => setEdit(null)}>Cancel</Btn></div>
          </div>
        )}
      </Drawer>
    </>
  );
}

export function BrandsAdmin() {
  return (
    <SimpleResource<Brand>
      title="Brands"
      collection="brands"
      columns={[["Name", (b) => b.name], ["Country", (b) => b.country], ["Slug", (b) => <span className="text-xs text-ivory/50">{b.slug}</span>], ["Active", (b) => (b.active ? "Yes" : "No")]]}
      empty={() => ({ name: "", country: "", description: { en: "", ru: "", uz: "" }, active: true })}
      form={(v, set) => (
        <>
          <Field label="Name"><input className={inputCls} value={v.name} onChange={(e) => set({ ...v, name: e.target.value })} /></Field>
          <Field label="Country"><input className={inputCls} value={v.country} onChange={(e) => set({ ...v, country: e.target.value })} /></Field>
          <Field label="Description"><I18nInputs area value={v.description!} onChange={(d) => set({ ...v, description: d })} /></Field>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={v.active} onChange={(e) => set({ ...v, active: e.target.checked })} /> Active</label>
        </>
      )}
    />
  );
}

export function CategoriesAdmin() {
  return (
    <SimpleResource<Category>
      title="Categories"
      collection="categories"
      columns={[["Name", (c) => c.name.en], ["RU / UZ", (c) => <span className="text-xs text-ivory/60">{c.name.ru} / {c.name.uz}</span>], ["Kind", (c) => c.kind], ["Slug", (c) => c.slug], ["Sort", (c) => c.sort]]}
      empty={() => ({ slug: "", kind: "collection", name: { en: "", ru: "", uz: "" }, sort: 50 })}
      form={(v, set) => (
        <>
          <Field label="Slug"><input className={inputCls} value={v.slug} onChange={(e) => set({ ...v, slug: e.target.value })} disabled={!!v.id} /></Field>
          <Field label="Kind"><select className={inputCls} value={v.kind} onChange={(e) => set({ ...v, kind: e.target.value as Category["kind"] })}>{["collection", "gender", "segment"].map((k) => <option key={k}>{k}</option>)}</select></Field>
          <Field label="Name"><I18nInputs value={v.name!} onChange={(d) => set({ ...v, name: d })} /></Field>
          <Field label="Sort order"><input type="number" className={inputCls} value={v.sort} onChange={(e) => set({ ...v, sort: +e.target.value })} /></Field>
        </>
      )}
    />
  );
}

export function CampaignsAdmin() {
  return (
    <SimpleResource<Campaign>
      title="Discount campaigns"
      collection="campaigns"
      columns={[["Code", (c) => <span className="font-mono text-gold">{c.code}</span>], ["Title", (c) => c.title.en], ["Discount", (c) => (c.type === "percent" ? `${c.value}%` : uzs(c.value))], ["Min. order", (c) => uzs(c.minSubtotal)], ["Window", (c) => <span className="text-xs">{c.startsAt?.slice(0, 10) ?? "—"} → {c.endsAt?.slice(0, 10) ?? "—"}</span>], ["Active", (c) => (c.active ? <span className="text-emerald-300">Active</span> : "Off")]]}
      empty={() => ({ code: "", title: { en: "", ru: "", uz: "" }, type: "percent", value: 10, minSubtotal: 0, active: false, startsAt: null, endsAt: null })}
      form={(v, set) => (
        <>
          <Field label="Code"><input className={inputCls} value={v.code} onChange={(e) => set({ ...v, code: e.target.value.toUpperCase() })} /></Field>
          <Field label="Title (shown on site)"><I18nInputs value={v.title!} onChange={(d) => set({ ...v, title: d })} /></Field>
          <div className="grid grid-cols-3 gap-3">
            <Field label="Type"><select className={inputCls} value={v.type} onChange={(e) => set({ ...v, type: e.target.value as Campaign["type"] })}><option value="percent">percent</option><option value="fixed">fixed UZS</option></select></Field>
            <Field label="Value"><input type="number" className={inputCls} value={v.value} onChange={(e) => set({ ...v, value: +e.target.value })} /></Field>
            <Field label="Min. order (UZS)"><input type="number" className={inputCls} value={v.minSubtotal} onChange={(e) => set({ ...v, minSubtotal: +e.target.value })} /></Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Starts"><input type="date" className={inputCls} value={v.startsAt?.slice(0, 10) ?? ""} onChange={(e) => set({ ...v, startsAt: e.target.value || null })} /></Field>
            <Field label="Ends"><input type="date" className={inputCls} value={v.endsAt?.slice(0, 10) ?? ""} onChange={(e) => set({ ...v, endsAt: e.target.value || null })} /></Field>
          </div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={v.active} onChange={(e) => set({ ...v, active: e.target.checked })} /> Active</label>
        </>
      )}
    />
  );
}

export function StoresAdmin() {
  return (
    <SimpleResource<StoreBranch>
      title="Boutiques"
      collection="stores"
      columns={[["Name", (s) => s.name], ["City", (s) => s.city], ["Phone", (s) => s.phone || "—"], ["Hours", (s) => s.hours], ["Verified", (s) => (s.isDemo ? <span className="text-gold">Demo</span> : "Verified")]]}
      empty={() => ({ name: "", address: { en: "", ru: "", uz: "" }, city: "Tashkent", phone: "", hours: "10:00–22:00", lat: 41.31, lng: 69.28, services: ["consultation", "pickup"], isDemo: false })}
      form={(v, set) => (
        <>
          <Field label="Name"><input className={inputCls} value={v.name} onChange={(e) => set({ ...v, name: e.target.value })} /></Field>
          <Field label="Address"><I18nInputs value={v.address!} onChange={(d) => set({ ...v, address: d })} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="City"><input className={inputCls} value={v.city} onChange={(e) => set({ ...v, city: e.target.value })} /></Field>
            <Field label="Phone (+998…)"><input className={inputCls} value={v.phone} onChange={(e) => set({ ...v, phone: e.target.value })} /></Field>
            <Field label="Hours"><input className={inputCls} value={v.hours} onChange={(e) => set({ ...v, hours: e.target.value })} /></Field>
            <Field label="Services (comma)"><input className={inputCls} value={v.services?.join(", ")} onChange={(e) => set({ ...v, services: e.target.value.split(",").map((x) => x.trim()).filter(Boolean) })} /></Field>
            <Field label="Latitude"><input type="number" step="0.0001" className={inputCls} value={v.lat} onChange={(e) => set({ ...v, lat: +e.target.value })} /></Field>
            <Field label="Longitude"><input type="number" step="0.0001" className={inputCls} value={v.lng} onChange={(e) => set({ ...v, lng: +e.target.value })} /></Field>
          </div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={v.isDemo} onChange={(e) => set({ ...v, isDemo: e.target.checked })} /> Demo data (not yet verified)</label>
        </>
      )}
    />
  );
}

// ───────────────────────────── Inquiries / reviews / subscribers ─────────────────────────────
export function InquiriesAdmin() {
  const { items, reload } = useCollection<Inquiry>("inquiries");
  const list = useMemo(() => (items ?? []).sort((a, b) => b.createdAt.localeCompare(a.createdAt)), [items]);
  return (
    <>
      <PageTitle title="Customer inquiries" />
      <div className="space-y-3">
        {list.map((q) => (
          <div key={q.id} className={cn("rounded border p-5", q.status === "new" ? "border-gold/30 bg-gold/[0.03]" : "border-ivory/10")}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="font-medium">{q.name} <span className="ml-2 text-xs text-ivory/50">{q.topic} · {fmtDate(q.createdAt)}</span></p>
              <Btn variant={q.status === "new" ? "gold" : "ghost"} onClick={async () => { await api(`inquiries/${q.id}`, { method: "PATCH", json: { status: q.status === "new" ? "handled" : "new" } }); reload(); }}>{q.status === "new" ? "Mark handled" : "Reopen"}</Btn>
            </div>
            <p className="mt-2 text-xs text-ivory/60">{q.phone && <a href={`tel:${q.phone}`} className="text-gold">{q.phone}</a>} {q.email && <a href={`mailto:${q.email}`} className="ml-2 text-gold">{q.email}</a>}</p>
            <p className="mt-3 text-sm whitespace-pre-wrap text-ivory/80">{q.message}</p>
          </div>
        ))}
        {items && list.length === 0 && <p className="text-ivory/40">No inquiries yet.</p>}
      </div>
    </>
  );
}

export function ReviewsAdmin() {
  const { items, reload } = useCollection<Review>("reviews");
  const { items: products } = useCollection<Product>("products");
  return (
    <>
      <PageTitle title="Review moderation" />
      <Table head={["Product", "Author", "Rating", "Review", "Status", ""]}>
        {(items ?? []).sort((a, b) => Number(a.approved) - Number(b.approved)).map((r) => (
          <tr key={r.id}>
            <td className="px-4 py-3">{products?.find((p) => p.id === r.productId)?.name ?? r.productId}</td>
            <td className="px-4 py-3">{r.name}</td>
            <td className="px-4 py-3 text-gold">{"★".repeat(r.rating)}</td>
            <td className="max-w-md px-4 py-3 text-ivory/75">{r.text}</td>
            <td className="px-4 py-3">{r.approved ? <span className="text-emerald-300">Published</span> : <span className="text-gold">Pending</span>}</td>
            <td className="px-4 py-3 text-right whitespace-nowrap">
              <Btn variant="ghost" onClick={async () => { await api(`reviews/${r.id}`, { method: "PATCH", json: { approved: !r.approved } }); reload(); }}>{r.approved ? "Unpublish" : "Approve"}</Btn>{" "}
              <Btn variant="danger" onClick={async () => { if (confirm("Delete review?")) { await api(`reviews/${r.id}`, { method: "DELETE" }); reload(); } }}>Delete</Btn>
            </td>
          </tr>
        ))}
      </Table>
    </>
  );
}

export function SubscribersAdmin() {
  const { items } = useCollection<Subscriber & { id: string }>("subscribers");
  const [csv, setCsv] = useState("");
  useEffect(() => setCsv("email,subscribed_at\n" + (items ?? []).map((s) => `${s.email},${s.createdAt}`).join("\n")), [items]);
  return (
    <>
      <PageTitle title="Newsletter subscribers">
        <a className="inline-flex h-9 items-center rounded border border-ivory/20 px-4 text-xs tracking-[0.12em] uppercase hover:border-ivory/60" href={`data:text/csv;charset=utf-8,${encodeURIComponent(csv)}`} download="subscribers.csv">Export CSV</a>
      </PageTitle>
      <Table head={["Email", "Subscribed"]}>
        {(items ?? []).map((s) => <tr key={s.id}><td className="px-4 py-3">{s.email}</td><td className="px-4 py-3 text-ivory/60">{fmtDate(s.createdAt)}</td></tr>)}
      </Table>
    </>
  );
}
