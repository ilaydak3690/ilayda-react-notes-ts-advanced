// backend/routes/auth/register.ts
import { Hono } from "npm:hono";
import { orm } from "../../db/drizzle.ts";
import { users } from "../../db/schema.ts";
import { hash } from "https://deno.land/x/bcrypt/mod.ts";
import { saveDb } from "../../db/connection.ts";
import { sql } from "npm:drizzle-orm";

export const registerRoute = new Hono();

registerRoute.post("/", async (c) => {
  const body = await c.req.json();
  const { email, password, name } = body;

  if (!email || !password || !name) {
    return c.json({ error: "Missing fields" }, 400);
  }
    // users tablosu yoksa otomatik oluştur
  await orm.run(sql`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      name TEXT NOT NULL
    )
  `);


  const password_hash = await hash(password);

  const inserted = await orm
    .insert(users)
    .values({ email, password_hash, name })
    .returning()
    .get();

  await saveDb();

  return c.json(inserted, 201);
});