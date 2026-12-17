import Link from "next/link";
import { desc, eq, sql } from "drizzle-orm";
import { Check, Download, Eye, EyeOff, Mail, RotateCcw, Star, Trash2 } from "lucide-react";
import { db } from "@/db";
import { contactMessages, newsletterSubscribers, products, reviews } from "@/db/schema";
import { getSettings } from "@/lib/settings";
import { formatDate, cn } from "@/lib/utils";
import { Card, Empty, PageHeader } from "@/components/admin/ui";
import { deleteMessage, setMessageHandled, setReviewApproved } from "@/actions/admin/messages";

export const metadata = { title: "Messages" };

export default async function AdminMessages({ searchParams }: { searchParams: Promise<{ show?: string }> }) {
  const sp = await searchParams;
  const showAll = sp.show === "all";
  const [msgs, [{ open }], [{ subs }], recentSubs, s] = await Promise.all([
    db.select().from(contactMessages).where(showAll ? undefined : eq(contactMessages.handled, false)).orderBy(desc(contactMessages.createdAt)).limit(100),
    db.select({ open: sql<number>`count(*) filter (where not ${contactMessages.handled})::int` }).from(contactMessages),
    db.select({ subs: sql<number>`count(*)::int` }).from(newsletterSubscribers),
    db.select().from(newsletterSubscribers).orderBy(desc(newsletterSubscribers.createdAt)).limit(8),
    getSettings(),
  ]);
  const latestReviews = await db
    .select({ id: reviews.id, authorName: reviews.authorName, rating: reviews.rating, title: reviews.title, body: reviews.body, approved: reviews.approved, createdAt: reviews.createdAt, product: products.name, slug: products.slug })
    .from(reviews).innerJoin(products, eq(products.id, reviews.productId))
    .orderBy(desc(reviews.createdAt)).limit(12);
  const dt = (d: Date) => formatDate(d, s.locale, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  return (
    <>
      <PageHeader title="Messages" description={`${open} open message${open === 1 ? "" : "s"} from the contact form · newsletter · review moderation.`} />
      <div className="grid gap-4 xl:grid-cols-[1fr_20rem]">
        <div>
          <div className="mb-4 flex gap-1">
            <Link href="/admin/messages" className={cn("chip !h-9", !showAll && "!bg-bone !text-ink")}>Open</Link>
            <Link href="/admin/messages?show=all" className={cn("chip !h-9", showAll && "!bg-bone !text-ink")}>All</Link>
          </div>
          {msgs.length === 0 ? <Empty>{showAll ? "No messages yet." : "Inbox zero — every message has been handled."}</Empty> : (
            <ul className="space-y-3">
              {msgs.map((m) => (
                <li key={m.id} className={cn("rounded-2xl border border-line p-5", m.handled && "opacity-60")} data-testid="message">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-medium">{m.subject}</p>
                      <p className="text-xs text-smoke">{m.name} · <a href={`mailto:${m.email}`} className="hover:text-bone">{m.email}</a> · {dt(m.createdAt)}</p>
                    </div>
                    <div className="flex gap-1">
                      <a href={`mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.subject}`)}`} className="btn btn-ghost btn-sm"><Mail className="size-3.5" /> Reply</a>
                      <form action={setMessageHandled.bind(null, m.id, !m.handled)}>
                        <button className="btn btn-ghost btn-sm" data-testid="toggle-handled">{m.handled ? <><RotateCcw className="size-3.5" /> Reopen</> : <><Check className="size-3.5" /> Mark handled</>}</button>
                      </form>
                      <form action={deleteMessage.bind(null, m.id)}>
                        <button className="grid size-9 place-items-center rounded-full text-smoke hover:bg-red-500/10 hover:text-red-300" aria-label="Delete message"><Trash2 className="size-4" /></button>
                      </form>
                    </div>
                  </div>
                  <p className="mt-3 whitespace-pre-line text-sm text-smoke">{m.message}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="space-y-4">
        <Card title="Newsletter" action={<a href="/api/admin/newsletter/export" className="btn btn-ghost btn-sm"><Download className="size-3.5" /> CSV</a>}>
          <p className="font-display text-4xl">{subs}</p>
          <p className="text-xs text-mist">subscribers</p>
          {recentSubs.length > 0 && (
            <ul className="mt-4 space-y-1.5 text-sm">
              {recentSubs.map((r) => <li key={r.email} className="flex justify-between gap-2"><span className="truncate">{r.email}</span><span className="shrink-0 text-xs text-mist">{formatDate(r.createdAt, s.locale)}</span></li>)}
            </ul>
          )}
          <p className="mt-4 text-xs text-mist">Import the CSV into your email platform (Klaviyo, Mailchimp…). Subscribers joined via the footer form.</p>
        </Card>
        <Card title="Latest reviews">
          {latestReviews.length === 0 ? <p className="text-sm text-smoke">No reviews yet.</p> : (
            <ul className="space-y-4">
              {latestReviews.map((r) => (
                <li key={r.id} className={cn("text-sm", !r.approved && "opacity-50")} data-testid="admin-review">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="flex items-center gap-1 font-mono text-xs text-accent">{r.rating}<Star className="size-3 fill-current" /> <span className="truncate text-smoke">· <Link href={`/product/${r.slug}#reviews`} className="hover:text-bone">{r.product}</Link></span></p>
                      <p className="truncate">{r.title}</p>
                      <p className="line-clamp-2 text-xs text-smoke">{r.body}</p>
                      <p className="text-xs text-mist">{r.authorName} · {formatDate(r.createdAt, s.locale)}{r.approved ? "" : " · hidden"}</p>
                    </div>
                    <form action={setReviewApproved.bind(null, r.id, !r.approved)}>
                      <button className="grid size-9 place-items-center rounded-full text-smoke hover:bg-bone/5 hover:text-bone" aria-label={r.approved ? "Hide review" : "Publish review"} title={r.approved ? "Hide from store" : "Publish"}>{r.approved ? <EyeOff className="size-4" /> : <Eye className="size-4" />}</button>
                    </form>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
        </div>
      </div>
    </>
  );
}
