import { Hono } from "npm:hono";
import { orm } from "../../db/drizzle.ts";
import { refresh_tokens } from "../../db/schema.ts";
import { eq } from "npm:drizzle-orm";
import { saveDb } from "../../db/connection.ts";

export const logoutRoute = new Hono();

logoutRoute.post("/", async (c) => {
  const body = await c.req.json().catch(() => ({} as any));
  const { refreshToken } = body;
  if (!refreshToken) return c.json({ error: "missing refreshToken" }, 400);

  // find and revoke refresh token by hash
  async function hashToken(t: string) {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t));
    return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
  }

  const tokenHash = await hashToken(refreshToken);
  const row = await orm.select().from(refresh_tokens).where(eq(refresh_tokens.token_hash, tokenHash)).get();
  if (!row) return c.json({ ok: true });

  await orm.update(refresh_tokens).set({ revoked: 1 }).where(eq(refresh_tokens.id, row.id)).run();
  await saveDb();

  return c.json({ ok: true });
});
