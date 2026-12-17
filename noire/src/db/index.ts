import "server-only";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set. Copy .env.example to .env and configure it.");

const globalForDb = globalThis as unknown as { __noireSql?: ReturnType<typeof postgres> };

// `prepare: false` keeps the client compatible with PgBouncer / Supabase transaction pooling.
const client =
  globalForDb.__noireSql ??
  postgres(url, { max: Number(process.env.DATABASE_POOL_SIZE ?? 10), prepare: false, idle_timeout: 20 });
if (process.env.NODE_ENV !== "production") globalForDb.__noireSql = client;

export const db = drizzle(client, { schema });
export type DB = typeof db;
export { schema };
