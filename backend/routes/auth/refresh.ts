import { Hono } from "npm:hono";
import { eq } from "npm:drizzle-orm";
import { orm } from "../../db/drizzle.ts";
import { users, refresh_tokens } from "../../db/schema.ts";
import * as jose from "npm:jose";
import { saveDb } from "../../db/connection.ts";

const JWT_SECRET = new TextEncoder().encode(
  Deno.env.get("JWT_SECRET") ?? "dev-secret",
);

export const refreshRoute = new Hono();

refreshRoute.post("/", async (c) => {
  const body = await c.req.json().catch(() => ({} as any));
  const { refreshToken } = body;
  if (!refreshToken) return c.json({ error: "missing refreshToken" }, 400);

  // find the hashed token in refresh_tokens
  async function hashToken(t: string) {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t));
    return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
  }

  const tokenHash = await hashToken(refreshToken);
  const row = await orm.select().from(refresh_tokens).where(eq(refresh_tokens.token_hash, tokenHash)).get();
  if (!row || row.revoked) return c.json({ error: "invalid refresh token" }, 401);
  if (!row.expires_at || Number(row.expires_at) < Date.now()) return c.json({ error: "refresh token expired" }, 401);

  // lookup user
  const user = await orm.select().from(users).where(eq(users.id, row.user_id)).get();
  if (!user) return c.json({ error: "user not found" }, 401);

  const token = await new jose.SignJWT({ sub: String(user.id), email: user.email })
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime("15m")
    .sign(JWT_SECRET);

  // revoke old row and insert rotated refresh token
  await orm.update(refresh_tokens).set({ revoked: 1 }).where(eq(refresh_tokens.id, row.id)).run();

  const newRefresh = crypto.randomUUID();
  const newExpires = Date.now() + 7 * 24 * 60 * 60 * 1000;
  const newHash = await hashToken(newRefresh);
  await orm.insert(refresh_tokens).values({ user_id: user.id, token_hash: newHash, expires_at: newExpires, created_at: Date.now() }).run();
  await saveDb();

  return c.json({ accessToken: token, refreshToken: newRefresh });
});
