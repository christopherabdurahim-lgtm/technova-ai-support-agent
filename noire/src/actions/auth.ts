"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import { endSession, getCurrentUser, hashPassword, startSession, verifyPassword } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";
import type { FormState } from "./engagement";

function safeNext(next: FormDataEntryValue | null, fallback: string) {
  const n = typeof next === "string" ? next : "";
  return n.startsWith("/") && !n.startsWith("//") && !n.startsWith("/\\") ? n : fallback;
}
async function clientIp() {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
}

const DUMMY_HASH = "$2b$12$v7i9G8i1qSfEdKGeSPm.eeLqwtVH.348dprea3HpPOn/Zv8prpOI6";

export async function login(_: FormState, form: FormData): Promise<FormState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  if (!email || !password) return { ok: false, message: "Enter your email and password." };
  const ip = await clientIp();
  const limit = rateLimit(`login:${ip}:${email}`, 6, 15 * 60_000);
  if (!limit.ok) return { ok: false, message: `Too many attempts. Try again in ${Math.ceil(limit.retryAfter / 60)} min.` };

  const user = await db.query.users.findFirst({ where: eq(users.email, email) });
  // Always run bcrypt so response time doesn't reveal whether the email exists.
  const valid = await verifyPassword(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !valid) return { ok: false, message: "Email or password is incorrect." };

  await startSession(user);
  redirect(safeNext(form.get("next"), user.role === "admin" ? "/admin" : "/account"));
}

const registerSchema = z.object({
  name: z.string().trim().min(2, "Enter your name").max(120),
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  password: z.string().min(8, "Use at least 8 characters").max(200).regex(/[A-Za-z]/, "Include a letter").regex(/[0-9]/, "Include a number"),
});

export async function register(_: FormState, form: FormData): Promise<FormState> {
  const parsed = registerSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const i of parsed.error.issues) errors[String(i.path[0])] ??= i.message;
    return { ok: false, message: "Please check the highlighted fields.", errors };
  }
  if (!rateLimit(`register:${await clientIp()}`, 5, 60 * 60_000).ok) return { ok: false, message: "Too many sign-ups from this network. Try later." };
  const exists = await db.query.users.findFirst({ where: eq(users.email, parsed.data.email), columns: { id: true } });
  if (exists) return { ok: false, message: "An account with this email already exists.", errors: { email: "Already registered — sign in instead" } };
  const [user] = await db
    .insert(users)
    .values({ name: parsed.data.name, email: parsed.data.email, passwordHash: await hashPassword(parsed.data.password) })
    .returning();
  await startSession(user);
  redirect(safeNext(form.get("next"), "/account?welcome=1"));
}

export async function logout() {
  await endSession();
  redirect("/");
}

const profileSchema = z.object({
  name: z.string().trim().min(2, "Enter your name").max(120),
  phone: z.string().trim().max(30).optional(),
});

export async function updateProfile(_: FormState, form: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: "Please sign in again." };
  const parsed = profileSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  await db.update(users).set({ name: parsed.data.name, phone: parsed.data.phone || null }).where(eq(users.id, user.id));
  return { ok: true, message: "Profile updated." };
}

export async function changePassword(_: FormState, form: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: "Please sign in again." };
  const current = String(form.get("current") ?? "");
  const next = registerSchema.shape.password.safeParse(form.get("next"));
  if (!next.success) return { ok: false, message: next.error.issues[0].message };
  const row = await db.query.users.findFirst({ where: eq(users.id, user.id) });
  if (!row || !(await verifyPassword(current, row.passwordHash))) return { ok: false, message: "Current password is incorrect." };
  const [updated] = await db
    .update(users)
    .set({ passwordHash: await hashPassword(next.data), sessionVersion: sql`${users.sessionVersion} + 1` })
    .where(eq(users.id, user.id))
    .returning();
  await startSession(updated); // other devices are signed out; this one stays in
  return { ok: true, message: "Password changed. Other devices have been signed out." };
}
