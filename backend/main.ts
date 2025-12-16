import { OpenAPIHono } from "npm:@hono/zod-openapi";
import { cors } from "npm:hono/cors";
import { tasksRoute } from "./routes/tasks.ts";
import { loginRoute } from "./routes/auth/login.ts";
import { registerRoute } from "./routes/auth/register.ts";
import { refreshRoute } from "./routes/auth/refresh.ts";
import { logoutRoute } from "./routes/auth/logout.ts";

const app = new OpenAPIHono();

// Tüm endpoint'ler için CORS
app.use("*", cors());

app.route("/api/tasks", tasksRoute);
app.route("/auth/login", loginRoute);
app.route("/auth/register", registerRoute);
app.route("/auth/refresh", refreshRoute);
app.route("/auth/logout", logoutRoute);

Deno.serve(app.fetch);