"use server";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { contactMessages, reviews } from "@/db/schema";
import { assertAdmin } from "@/lib/auth";

export async function setMessageHandled(id: string, handled: boolean) {
  await assertAdmin();
  if (!z.string().uuid().safeParse(id).success) return;
  await db.update(contactMessages).set({ handled }).where(eq(contactMessages.id, id));
  revalidatePath("/admin/messages");
}

export async function deleteMessage(id: string) {
  await assertAdmin();
  if (!z.string().uuid().safeParse(id).success) return;
  await db.delete(contactMessages).where(eq(contactMessages.id, id));
  revalidatePath("/admin/messages");
}

export async function setReviewApproved(id: string, approved: boolean) {
  await assertAdmin();
  if (!z.string().uuid().safeParse(id).success) return;
  const [r] = await db.update(reviews).set({ approved }).where(eq(reviews.id, id)).returning({ productId: reviews.productId });
  if (r) revalidatePath("/", "layout");
  revalidatePath("/admin/messages");
}
