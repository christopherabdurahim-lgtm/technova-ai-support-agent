"use client";
import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { Loader2, Star } from "lucide-react";
import { submitReview } from "@/actions/engagement";
import { useKeptValues } from "@/hooks/use-kept-values";
import { formatDate, cn } from "@/lib/utils";

type Review = { id: string; authorName: string; rating: number; title: string; body: string; createdAt: Date | string };

export function Reviews({ productId, productSlug, reviews, rating, defaultName }: { productId: string; productSlug: string; reviews: Review[]; rating: number; defaultName?: string }) {
  const [state, action, pending] = useActionState(submitReview, null);
  const [kept, submit] = useKeptValues(action);
  const [writing, setWriting] = useState(false);
  const [stars, setStars] = useState(0);
  const [visible, setVisible] = useState(4);
  useEffect(() => { if (state?.ok) { setWriting(false); setStars(0); } }, [state]);
  const dist = [5, 4, 3, 2, 1].map((n) => ({ n, c: reviews.filter((r) => r.rating === n).length }));

  return (
    <section id="reviews" className="container-x scroll-mt-28 py-24" aria-labelledby="reviews-title">
      <div className="grid gap-14 lg:grid-cols-[22rem_1fr]">
        <div>
          <p className="eyebrow">Client reviews</p>
          <h2 id="reviews-title" className="display mt-3 text-5xl md:text-6xl">{reviews.length ? rating.toFixed(1) : "—"}<span className="text-2xl text-mist"> / 5</span></h2>
          <div className="mt-3 flex">{[1, 2, 3, 4, 5].map((i) => <Star key={i} className={cn("size-4", i <= Math.round(rating) ? "fill-bone text-bone" : "text-mist")} />)}</div>
          <p className="mt-2 text-sm text-smoke">Based on {reviews.length} {reviews.length === 1 ? "review" : "reviews"}</p>
          <div className="mt-6 space-y-2">
            {dist.map((d) => (
              <div key={d.n} className="flex items-center gap-3 text-xs text-smoke">
                <span className="w-3 font-mono">{d.n}</span>
                <div className="h-1 flex-1 overflow-hidden rounded-full bg-line"><div className="h-full rounded-full bg-gradient-to-r from-primary to-accent" style={{ width: `${reviews.length ? (d.c / reviews.length) * 100 : 0}%` }} /></div>
                <span className="w-5 text-right font-mono">{d.c}</span>
              </div>
            ))}
          </div>
          {defaultName !== undefined ? (
            <button onClick={() => setWriting((v) => !v)} className="btn btn-ghost mt-8 w-full" data-testid="write-review">{writing ? "Cancel" : "Write a review"}</button>
          ) : (
            <Link href={`/login?next=${encodeURIComponent(`/product/${productSlug}`)}`} className="btn btn-ghost mt-8 w-full" data-testid="write-review">Sign in to write a review</Link>
          )}
          {state?.ok && <p className="mt-3 text-sm text-primary" role="status">{state.message}</p>}
        </div>

        <div>
          {writing && (
            <form action={submit} className="mb-12 space-y-4 rounded-3xl border border-line p-6 md:p-8">
              <input type="hidden" name="productId" value={productId} />
              <input type="hidden" name="rating" value={stars} />
              <div>
                <span className="label">Your rating</span>
                <div className="flex gap-1" role="radiogroup" aria-label="Rating">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <button key={i} type="button" role="radio" aria-checked={stars === i} aria-label={`${i} star${i > 1 ? "s" : ""}`} onClick={() => setStars(i)} className="p-1">
                      <Star className={cn("size-6 transition", i <= stars ? "fill-accent text-accent" : "text-mist hover:text-bone")} />
                    </button>
                  ))}
                </div>
                {state?.errors?.rating && <p className="mt-1 text-xs text-red-300">{state.errors.rating}</p>}
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label htmlFor="r-name" className="label">Name</label>
                  <input id="r-name" name="authorName" defaultValue={kept.authorName ?? defaultName} className="field" aria-invalid={!!state?.errors?.authorName} />
                  {state?.errors?.authorName && <p className="mt-1 text-xs text-red-300">{state.errors.authorName}</p>}
                </div>
                <div>
                  <label htmlFor="r-title" className="label">Title</label>
                  <input id="r-title" name="title" defaultValue={kept.title} className="field" aria-invalid={!!state?.errors?.title} />
                  {state?.errors?.title && <p className="mt-1 text-xs text-red-300">{state.errors.title}</p>}
                </div>
              </div>
              <div>
                <label htmlFor="r-body" className="label">Review</label>
                <textarea id="r-body" name="body" rows={4} defaultValue={kept.body} className="field" aria-invalid={!!state?.errors?.body} />
                {state?.errors?.body && <p className="mt-1 text-xs text-red-300">{state.errors.body}</p>}
              </div>
              {state && !state.ok && <p className="text-sm text-red-300" role="alert">{state.message}</p>}
              <button disabled={pending} className="btn btn-primary">{pending ? <Loader2 className="size-4 animate-spin" /> : "Publish review"}</button>
            </form>
          )}
          {reviews.length === 0 ? (
            <p className="text-smoke">No reviews yet — be the first to share your thoughts.</p>
          ) : (
            <ul className="divide-y divide-line border-y border-line">
              {reviews.slice(0, visible).map((r) => (
                <li key={r.id} className="grid gap-3 py-8 md:grid-cols-[12rem_1fr]">
                  <div>
                    <p className="font-medium">{r.authorName}</p>
                    <p className="mt-1 font-mono text-[0.65rem] uppercase tracking-[0.18em] text-mist">{formatDate(r.createdAt)}</p>
                  </div>
                  <div>
                    <div className="flex">{[1, 2, 3, 4, 5].map((i) => <Star key={i} className={cn("size-3.5", i <= r.rating ? "fill-bone text-bone" : "text-mist")} />)}</div>
                    <p className="mt-3 font-display text-2xl">{r.title}</p>
                    <p className="mt-2 leading-relaxed text-smoke">{r.body}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
          {visible < reviews.length && <button onClick={() => setVisible((v) => v + 4)} className="btn btn-ghost mt-8">Show more reviews</button>}
        </div>
      </div>
    </section>
  );
}
