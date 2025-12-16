// backend/routes/auth/login.ts
import { Hono } from "npm:hono";
import { eq } from "npm:drizzle-orm";
import { orm } from "../../db/drizzle.ts";
import { users } from "../../db/schema.ts";
import { compare } from "https://deno.land/x/bcrypt/mod.ts";
import * as jose from "npm:jose";
import { saveDb } from "../../db/connection.ts";
import { sql } from "npm:drizzle-orm";
import { refresh_tokens } from "../../db/schema.ts";

const JWT_SECRET = new TextEncoder().encode(
  Deno.env.get("JWT_SECRET") ?? "dev-secret",
);

export const loginRoute = new Hono();

loginRoute.post("/", async (c) => {
  const body = await c.req.json();
  const { email, password } = body;

  if (!email || !password) {
    return c.json({ error: "Missing email or password" }, 400);
  }

  const user = await orm
    .select()
    .from(users)
    .where(eq(users.email, email))
    .get();

  if (!user) {
    return c.json({ error: "Invalid credentials" }, 401);
  }

  const ok = await compare(password, user.password_hash);
  if (!ok) {
    return c.json({ error: "Invalid credentials" }, 401);
  }

  const token = await new jose.SignJWT({
    sub: String(user.id),
    email: user.email,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime("15m")
    .sign(JWT_SECRET);
  // ensure the refresh_tokens table exists (dev-friendly)
  await orm.run(sql`
    CREATE TABLE IF NOT EXISTS refresh_tokens (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      token_hash TEXT NOT NULL,
      expires_at INTEGER NOT NULL,
      revoked INTEGER DEFAULT 0,
      created_at INTEGER
    )
  `);

  // generate a refresh token (raw returned to client) and store its hash
  const refreshToken = crypto.randomUUID();
  const expiresAt = Date.now() + 7 * 24 * 60 * 60 * 1000; // 7 days in ms

  async function hashToken(t: string) {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t));
    return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
  }

  const tokenHash = await hashToken(refreshToken);

  await orm.insert(refresh_tokens).values({ user_id: user.id, token_hash: tokenHash, expires_at: expiresAt, created_at: Date.now() }).run();
  await saveDb();

  return c.json({ accessToken: token, refreshToken });
});