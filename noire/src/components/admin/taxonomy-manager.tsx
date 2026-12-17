"use client";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Loader2, Pencil, Plus, Trash2, X } from "lucide-react";
import { deleteTaxonomy, saveTaxonomy } from "@/actions/admin/products";
import { cn } from "@/lib/utils";

export type TaxItem = { id: number; name: string; slug: string; description: string; tagline?: string; image: string | null; featured?: boolean; count: number };
type Kind = "category" | "collection";
const blank = (): Omit<TaxItem, "id" | "count"> & { id?: number } => ({ name: "", slug: "", description: "", tagline: "", image: "", featured: false });

export function TaxonomyManager({ kind, items }: { kind: Kind; items: TaxItem[] }) {
  const router = useRouter();
  const [editing, setEditing] = useState<ReturnType<typeof blank> | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const [uploading, setUploading] = useState(false);
  const noun = kind === "category" ? "category" : "collection";

  const upload = async (file: File | undefined) => {
    if (!file || !editing) return;
    setUploading(true);
    const body = new FormData();
    body.append("file", file);
    const res = await fetch("/api/admin/upload", { method: "POST", body });
    const data = await res.json();
    setUploading(false);
    if (!res.ok) return setMsg({ ok: false, text: data.error ?? "Upload failed" });
    setEditing({ ...editing, image: data.urls[0] });
  };

  const save = () => {
    if (!editing) return;
    start(async () => {
      const r = await saveTaxonomy({ kind, ...editing, image: editing.image || null });
      setMsg({ ok: r.ok, text: r.message });
      if (r.ok) { setEditing(null); router.refresh(); }
    });
  };
  const remove = (t: TaxItem) => {
    if (!confirm(`Delete the ${noun} “${t.name}”?${t.count ? ` Its ${t.count} products stay in the catalogue without a ${noun}.` : ""}`)) return;
    start(async () => {
      const r = await deleteTaxonomy(kind, t.id);
      setMsg({ ok: r.ok, text: r.message });
      router.refresh();
    });
  };

  return (
    <section className="rounded-2xl border border-line p-5" data-testid={`tax-${kind}`}>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-sm font-medium">{kind === "category" ? "Categories" : "Collections"} <span className="text-mist">({items.length})</span></h2>
        <button type="button" onClick={() => { setEditing(blank()); setMsg(null); }} className="btn btn-ghost btn-sm" data-testid={`add-${kind}`}><Plus className="size-3.5" /> Add {noun}</button>
      </div>
      {msg && <p className={cn("mb-3 text-sm", msg.ok ? "text-emerald-300" : "text-red-300")} role="status">{msg.text}</p>}
      {editing && (
        <div className="mb-4 space-y-3 rounded-xl border border-primary/40 bg-primary/5 p-4">
          <div className="flex items-center justify-between">
            <p className="text-sm">{editing.id ? `Edit ${noun}` : `New ${noun}`}</p>
            <button type="button" onClick={() => setEditing(null)} aria-label="Close editor" className="text-smoke hover:text-bone"><X className="size-4" /></button>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            <div><label className="label" htmlFor={`${kind}-name`}>Name</label><input id={`${kind}-name`} value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} className="field !h-10 !text-sm" data-testid={`${kind}-name`} /></div>
            <div><label className="label" htmlFor={`${kind}-slug`}>Slug (optional)</label><input id={`${kind}-slug`} value={editing.slug} onChange={(e) => setEditing({ ...editing, slug: e.target.value })} className="field !h-10 font-mono !text-sm" /></div>
          </div>
          {kind === "collection" && <div><label className="label" htmlFor="col-tag">Tagline</label><input id="col-tag" value={editing.tagline} onChange={(e) => setEditing({ ...editing, tagline: e.target.value })} className="field !h-10 !text-sm" /></div>}
          <div><label className="label" htmlFor={`${kind}-desc`}>Description</label><textarea id={`${kind}-desc`} rows={3} value={editing.description} onChange={(e) => setEditing({ ...editing, description: e.target.value })} className="field !text-sm" /></div>
          <div>
            <label className="label" htmlFor={`${kind}-img`}>Image</label>
            <div className="flex gap-2">
              <input id={`${kind}-img`} value={editing.image ?? ""} onChange={(e) => setEditing({ ...editing, image: e.target.value })} placeholder="https://… or upload" className="field !h-10 !text-sm" />
              <label className="btn btn-ghost btn-sm cursor-pointer">{uploading ? <Loader2 className="size-4 animate-spin" /> : "Upload"}<input type="file" accept="image/*" hidden onChange={(e) => void upload(e.target.files?.[0])} /></label>
            </div>
          </div>
          {kind === "collection" && <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!editing.featured} onChange={(e) => setEditing({ ...editing, featured: e.target.checked })} className="accent-[var(--brand-primary)]" /> Feature on homepage</label>}
          <button type="button" onClick={save} disabled={pending} className="btn btn-primary btn-sm" data-testid={`save-${kind}`}>{pending ? <Loader2 className="size-4 animate-spin" /> : "Save"}</button>
        </div>
      )}
      <ul className="divide-y divide-line">
        {items.map((t) => (
          <li key={t.id} className="flex items-center gap-3 py-3">
            <span className="relative size-11 shrink-0 overflow-hidden rounded-lg bg-panel">{t.image && <Image src={t.image} alt="" fill sizes="44px" className="object-cover" unoptimized={!t.image.startsWith("/")} />}</span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm">{t.name}{t.featured && <span className="ml-2 text-[0.65rem] text-primary">Featured</span>}</p>
              <p className="truncate text-xs text-mist">/{t.slug} · {t.count} products</p>
            </div>
            <button type="button" onClick={() => { setEditing({ id: t.id, name: t.name, slug: t.slug, description: t.description, tagline: t.tagline ?? "", image: t.image ?? "", featured: t.featured }); setMsg(null); }} aria-label={`Edit ${t.name}`} className="grid size-9 place-items-center rounded-full text-smoke hover:bg-bone/5 hover:text-bone"><Pencil className="size-4" /></button>
            <button type="button" onClick={() => remove(t)} aria-label={`Delete ${t.name}`} className="grid size-9 place-items-center rounded-full text-smoke hover:bg-red-500/10 hover:text-red-300"><Trash2 className="size-4" /></button>
          </li>
        ))}
      </ul>
    </section>
  );
}
