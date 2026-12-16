"use client";
import { useState } from "react";
import { useI18n, useSession } from "../providers";
import { IconStar } from "../icons";
import { Reveal, SectionHeading } from "../motion";
import type { Review } from "@/lib/types";

export function Stars({ value, size = 14 }: { value: number; size?: number }) {
  return (
    <span className="inline-flex text-gold" aria-label={`${value}/5`}>
      {[1, 2, 3, 4, 5].map((i) => <IconStar key={i} filled={i <= Math.round(value)} width={size} height={size} />)}
    </span>
  );
}

export function Reviews({ productId, reviews }: { productId: string; reviews: Review[] }) {
  const { t, locale } = useI18n();
  const session = useSession();
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(5);
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const avg = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0;

  return (
    <section className="border-t border-ivory/10 bg-coal/60 py-24 md:py-32">
      <div className="mx-auto grid max-w-[1300px] gap-14 px-6 md:grid-cols-[1fr_1.6fr] md:px-10">
        <div>
          <SectionHeading eyebrow="LUXÉ" title={t.product.reviews} />
          {reviews.length > 0 && (
            <div className="mt-8 flex items-center gap-4">
              <span className="font-display text-6xl">{avg.toFixed(1)}</span>
              <div><Stars value={avg} size={18} /><p className="text-xs text-ivory/45">{reviews.length}</p></div>
            </div>
          )}
          <button onClick={() => setOpen((v) => !v)} className="btn btn-ghost mt-10" data-testid="write-review">{t.product.writeReview}</button>
        </div>
        <div>
          {open && (
            state === "done" ? (
              <p className="font-display mb-10 text-2xl text-gold" role="status">{t.product.reviewThanks}</p>
            ) : (
              <form
                className="mb-14 grid gap-5 border border-gold/20 p-6 md:p-8"
                onSubmit={async (e) => {
                  e.preventDefault();
                  const f = new FormData(e.currentTarget);
                  setState("sending");
                  const r = await fetch("/api/reviews", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ productId, rating, name: f.get("name"), text: f.get("text") }) });
                  setState(r.ok ? "done" : "error");
                }}
              >
                <div>
                  <p className="label mb-3 text-ivory/60">{t.product.rating}</p>
                  <div className="flex gap-1" role="radiogroup" aria-label={t.product.rating}>
                    {[1, 2, 3, 4, 5].map((i) => (
                      <button type="button" key={i} role="radio" aria-checked={rating === i} aria-label={`${i}`} onClick={() => setRating(i)} className="text-gold transition-transform hover:scale-110"><IconStar filled={i <= rating} width={24} height={24} /></button>
                    ))}
                  </div>
                </div>
                <input name="name" required maxLength={60} defaultValue={session?.name ?? ""} placeholder={t.product.yourName} className="field" />
                <textarea name="text" required minLength={10} maxLength={1500} rows={4} placeholder={t.product.yourReview} className="field resize-none" />
                <button className="btn btn-gold justify-self-start" disabled={state === "sending"}>{t.product.submit}</button>
                {state === "error" && <p className="text-sm text-red-300">{t.common.error}</p>}
              </form>
            )
          )}
          {reviews.length === 0 ? (
            <p className="font-display text-2xl text-ivory/50">{t.product.noReviews}</p>
          ) : (
            <ul className="divide-y divide-ivory/10">
              {reviews.map((r, i) => (
                <Reveal key={r.id} delay={i * 0.05}>
                  <li className="py-7">
                    <div className="mb-3 flex items-center justify-between"><span className="font-display text-xl">{r.name}</span><Stars value={r.rating} /></div>
                    <p className="leading-relaxed text-ivory/70">{r.text}</p>
                    <p className="mt-3 text-[11px] text-ivory/30">{new Date(r.createdAt).toLocaleDateString(locale === "en" ? "en-GB" : locale === "ru" ? "ru-RU" : "uz-UZ")}</p>
                  </li>
                </Reveal>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
