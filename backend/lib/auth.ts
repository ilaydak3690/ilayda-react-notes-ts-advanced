// backend/lib/auth.ts
import type { Context, Next } from "npm:hono";
import * as jose from "npm:jose";

const JWT_SECRET = new TextEncoder().encode(
  Deno.env.get("JWT_SECRET") ?? "dev-secret",
);

export async function requireAuth(c: Context, next: Next) {
  const authHeader = c.req.header("authorization") ?? "";
  const token = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7)
    : null;

  if (!token) {
    return c.json({ error: "Unauthorized: missing token" }, 401);
  }

  try {
    const { payload } = await jose.jwtVerify(token, JWT_SECRET);
    // user bilgisini context'e koy (istersen ileride kullanırsın)
    c.set("user", payload);
    await next();
  } catch {
    return c.json({ error: "Unauthorized: invalid token" }, 401);
  }
}