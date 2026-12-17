"use server";
import { headers } from "next/headers";
import { and, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { contactMessages, newsletterSubscribers, products, reviews, wishlistItems } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";
import { revalidatePath } from "next/cache";

export type FormState = { ok: boolean; message: string; errors?: Record<string, string> } | null;

async function ip() {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "local";
}

function fieldErrors(e: z.ZodError) {
  const out: Record<string, string> = {};
  for (const issue of e.issues) out[String(issue.path[0])] ??= issue.message;
  return out;
}

export async function subscribeNewsletter(_: FormState, form: FormData): Promise<FormState> {
  const parsed = z.string().trim().toLowerCase().email("Enter a valid email").safeParse(form.get("email"));
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  if (!rateLimit(`nl:${await ip()}`, 5, 60_000).ok) return { ok: false, message: "Too many attempts — try again in a minute." };
  await db.insert(newsletterSubscribers).values({ email: parsed.data }).onConflictDoNothing();
  return { ok: true, message: "Welcome to the inner circle. Watch your inbox." };
}

const contactSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name").max(120),
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  subject: z.string().trim().min(2, "Add a subject").max(160),
  message: z.string().trim().min(10, "Tell us a little more (10+ characters)").max(4000),
});

export async function sendContactMessage(_: FormState, form: FormData): Promise<FormState> {
  if (form.get("company")) return { ok: true, message: "Thank you — we'll reply within one business day." }; // honeypot
  const parsed = contactSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { ok: false, message: "Please check the highlighted fields.", errors: fieldErrors(parsed.error) };
  if (!rateLimit(`contact:${await ip()}`, 4, 10 * 60_000).ok) return { ok: false, message: "Too many messages — please try again later." };
  await db.insert(contactMessages).values(parsed.data);
  return { ok: true, message: "Thank you — our concierge will reply within one business day." };
}

const reviewSchema = z.object({
  productId: z.string().uuid(),
  rating: z.coerce.number().int().min(1, "Choose a rating").max(5),
  title: z.string().trim().min(2, "Add a short title").max(120),
  body: z.string().trim().min(10, "Write at least 10 characters").max(2000),
  authorName: z.string().trim().min(2, "Enter your name").max(80),
});

export async function submitReview(_: FormState, form: FormData): Promise<FormState> {
  const parsed = reviewSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { ok: false, message: "Please check the highlighted fields.", errors: fieldErrors(parsed.error) };
  if (!rateLimit(`review:${await ip()}`, 5, 10 * 60_000).ok) return { ok: false, message: "Too many reviews — please try again later." };
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: "Please sign in to write a review." };
  const product = await db.query.products.findFirst({ where: eq(products.id, parsed.data.productId), columns: { slug: true } });
  if (!product) return { ok: false, message: "Product not found." };
  const already = await db.query.reviews.findFirst({ where: and(eq(reviews.productId, parsed.data.productId), eq(reviews.userId, user.id)), columns: { id: true } });
  if (already) return { ok: false, message: "You have already reviewed this piece." };
  await db.insert(reviews).values({ ...parsed.data, userId: user.id });
  revalidatePath(`/product/${product.slug}`);
  return { ok: true, message: "Thank you — your review is live." };
}

/** Wishlist sync for signed-in users; guests keep it in localStorage only. */
export async function syncWishlist(localIds: string[]): Promise<{ ids: string[]; signedIn: boolean }> {
  const user = await getCurrentUser();
  if (!user) return { ids: localIds, signedIn: false };
  const candidates = localIds.filter((id) => /^[0-9a-f-]{36}$/i.test(id)).slice(0, 200);
  const valid = candidates.length
    ? (await db.select({ id: products.id }).from(products).where(inArray(products.id, candidates))).map((r) => r.id)
    : [];
  if (valid.length)
    await db.insert(wishlistItems).values(valid.map((productId) => ({ userId: user.id, productId }))).onConflictDoNothing();
  const rows = await db.select({ id: wishlistItems.productId }).from(wishlistItems).where(eq(wishlistItems.userId, user.id));
  return { ids: rows.map((r) => r.id), signedIn: true };
}

export async function setWishlisted(productId: string, saved: boolean) {
  const user = await getCurrentUser();
  if (!user || !/^[0-9a-f-]{36}$/i.test(productId)) return;
  const exists = await db.query.products.findFirst({ where: eq(products.id, productId), columns: { id: true } });
  if (!exists) return;
  if (saved) await db.insert(wishlistItems).values({ userId: user.id, productId }).onConflictDoNothing();
  else await db.delete(wishlistItems).where(and(eq(wishlistItems.userId, user.id), eq(wishlistItems.productId, productId)));
}
