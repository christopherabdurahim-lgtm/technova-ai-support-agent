/** Create or promote an admin:  npm run admin:create -- email@example.com "Full Name" "password" */
import "dotenv/config";
import bcrypt from "bcryptjs";
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "../src/db/schema";

async function main() {
  const [email, name = "Admin", password] = process.argv.slice(2);
  if (!email || !password || password.length < 10) {
    console.error('Usage: npm run admin:create -- <email> "<name>" "<password (10+ chars)>"');
    process.exit(1);
  }
  const client = postgres(process.env.DATABASE_URL!, { max: 1, prepare: false });
  const db = drizzle(client, { schema });
  const hash = await bcrypt.hash(password, 12);
  await db
    .insert(schema.users)
    .values({ email: email.toLowerCase(), name, passwordHash: hash, role: "admin" })
    .onConflictDoUpdate({
      target: schema.users.email,
      set: { role: "admin", passwordHash: hash, sessionVersion: sql`${schema.users.sessionVersion} + 1` },
    });
  console.log(`✓ ${email} is now an admin`);
  await client.end();
}
main();
