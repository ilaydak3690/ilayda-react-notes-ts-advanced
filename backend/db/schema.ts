import { sqliteTable, integer, text } from "npm:drizzle-orm/sqlite-core";
import { sql } from 'drizzle-orm';

export const tasks = sqliteTable("tasks", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  title: text("title").notNull(),
  status: text("status").default("todo"),
  priority: text("priority").default("medium"),
  module: text("module"),
  createdAt: integer("created_at").default(Math.floor(Date.now() / 1000)),
});

export const users = sqliteTable("users", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  email: text("email").notNull().unique(),
  password_hash: text("password_hash").notNull(),
  name: text("name").notNull(),
  // keep users minimal; refresh tokens stored in separate table
});

export const refresh_tokens = sqliteTable("refresh_tokens", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  user_id: integer("user_id").notNull(),
  token_hash: text("token_hash").notNull(),
  expires_at: integer("expires_at").notNull(),
  revoked: integer("revoked").default(0),
  created_at: integer("created_at").default(Math.floor(Date.now() / 1000)),
});