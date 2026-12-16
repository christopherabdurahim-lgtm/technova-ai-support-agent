import "server-only";
import { cookies } from "next/headers";
import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "crypto";
import { promises as fs } from "fs";
import path from "path";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { db, newId, supabaseConfigured } from "./db";
import type { Role, SessionUser } from "@/lib/types";

/**
 * Authentication with role-based permissions.
 *  - Supabase mode: Supabase Auth (email + password) and a `profiles.role` column.
 *  - File mode: scrypt-hashed users in .data/users.json and an HMAC-signed, httpOnly cookie.
 * Roles: customer < manager < admin.
 */

const COOKIE = "luxe_session";
const MAX_AGE = 60 * 60 * 24 * 14;
const rank: Record<Role, number> = { customer: 0, manager: 1, admin: 2 };

export const DEV_ADMIN = { email: "admin@luxe.local", password: "luxe-admin-demo" };
export function adminCredentials() {
  if (process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) return { email: process.env.ADMIN_EMAIL.toLowerCase(), password: process.env.ADMIN_PASSWORD };
  // Demo credentials exist only outside production.
  return process.env.NODE_ENV === "production" ? null : DEV_ADMIN;
}

let secretPromise: Promise<string> | null = null;
function sessionSecret() {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16) return Promise.resolve(process.env.SESSION_SECRET);
  secretPromise ??= (async () => {
    const file = path.join(process.cwd(), ".data", "session-secret");
    try {
      return await fs.readFile(file, "utf8");
    } catch {
      const s = randomBytes(32).toString("hex");
      await fs.mkdir(path.dirname(file), { recursive: true });
      await fs.writeFile(file, s, { mode: 0o600 });
      return s;
    }
  })();
  return secretPromise;
}

function hashPassword(pw: string) {
  const salt = randomBytes(16).toString("hex");
  return `scrypt$${salt}$${scryptSync(pw, salt, 64).toString("hex")}`;
}
function verifyPassword(pw: string, stored: string) {
  const [, salt, hash] = stored.split("$");
  if (!salt || !hash) return false;
  const a = Buffer.from(hash, "hex");
  const b = scryptSync(pw, salt, 64);
  return a.length === b.length && timingSafeEqual(a, b);
}

async function sign(payload: object) {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const mac = createHmac("sha256", await sessionSecret()).update(body).digest("base64url");
  return `${body}.${mac}`;
}
async function unsign(token: string): Promise<{ uid: string; exp: number } | null> {
  const [body, mac] = token.split(".");
  if (!body || !mac) return null;
  const expected = createHmac("sha256", await sessionSecret()).update(body).digest("base64url");
  if (mac.length !== expected.length || !timingSafeEqual(Buffer.from(mac), Buffer.from(expected))) return null;
  const data = JSON.parse(Buffer.from(body, "base64url").toString());
  return data.exp > Date.now() ? data : null;
}

// ───────────────────────────── Supabase helpers ─────────────────────────────
async function supabaseServer() {
  const store = await cookies();
  return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => list.forEach(({ name, value, options }) => store.set(name, value, options)),
    },
  });
}
function supabaseAdmin() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
}

// ───────────────────────────── Public API ─────────────────────────────
export async function getSession(): Promise<SessionUser | null> {
  if (supabaseConfigured) {
    const sb = await supabaseServer();
    const { data } = await sb.auth.getUser();
    if (!data.user) return null;
    const { data: profile } = await supabaseAdmin().from("profiles").select("role,name").eq("id", data.user.id).maybeSingle();
    return { id: data.user.id, email: data.user.email ?? "", name: profile?.name ?? "", role: (profile?.role as Role) ?? "customer" };
  }
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const s = await unsign(token).catch(() => null);
  if (!s) return null;
  const u = await db.get("users", s.uid);
  return u ? { id: u.id, email: u.email, name: u.name, role: u.role } : null;
}

export async function requireRole(min: Role): Promise<SessionUser | null> {
  const s = await getSession();
  return s && rank[s.role] >= rank[min] ? s : null;
}

async function setCookie(uid: string) {
  (await cookies()).set(COOKIE, await sign({ uid, exp: Date.now() + MAX_AGE * 1000 }), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function signIn(email: string, password: string): Promise<SessionUser | null> {
  email = email.trim().toLowerCase();
  if (supabaseConfigured) {
    const sb = await supabaseServer();
    const { error } = await sb.auth.signInWithPassword({ email, password });
    return error ? null : getSession();
  }
  let users = await db.list("users");
  const admin = adminCredentials();
  // Bootstrap the configured administrator on first sign-in.
  if (admin && email === admin.email && !users.some((u) => u.email === email)) {
    await db.put("users", { id: newId("u_"), email, name: "Administrator", phone: "", role: "admin", passwordHash: hashPassword(admin.password), createdAt: new Date().toISOString() });
    users = await db.list("users");
  }
  const u = users.find((x) => x.email === email);
  if (!u || !verifyPassword(password, u.passwordHash)) return null;
  await setCookie(u.id);
  return { id: u.id, email: u.email, name: u.name, role: u.role };
}

export async function signUp(input: { email: string; password: string; name: string; phone: string }): Promise<SessionUser | { error: string }> {
  const email = input.email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || input.password.length < 8) return { error: "invalid" };
  if (supabaseConfigured) {
    const sb = await supabaseServer();
    const { data, error } = await sb.auth.signUp({ email, password: input.password, options: { data: { name: input.name } } });
    if (error || !data.user) return { error: error?.message ?? "signup_failed" };
    await supabaseAdmin().from("profiles").upsert({ id: data.user.id, name: input.name, phone: input.phone, role: "customer" });
    return (await getSession()) ?? { error: "confirm_email" };
  }
  const users = await db.list("users");
  if (users.some((u) => u.email === email)) return { error: "exists" };
  const u = { id: newId("u_"), email, name: input.name.trim(), phone: input.phone, role: "customer" as Role, passwordHash: hashPassword(input.password), createdAt: new Date().toISOString() };
  await db.put("users", u);
  await setCookie(u.id);
  return { id: u.id, email: u.email, name: u.name, role: u.role };
}

export async function signOut() {
  if (supabaseConfigured) await (await supabaseServer()).auth.signOut();
  (await cookies()).delete(COOKIE);
}
