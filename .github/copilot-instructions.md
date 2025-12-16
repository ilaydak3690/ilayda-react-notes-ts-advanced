**Repository Overview**
- **Tech stack**: Frontend is React + TypeScript + Vite (`/src/*`). Backend is a Deno service using Hono/OpenAPI (`/backend/*`) and Drizzle ORM with sql.js.
- **Run dev**: Frontend via `npm run dev` at project root. Backend via `cd backend && deno task dev` (see `backend/deno.json`).

**Big Picture / Architecture**
- **Frontend**: `src/` contains the UI. `src/TaskApp.tsx` is the main app that talks to the API at `http://localhost:8000/api`. `src/taskReducer.ts` defines the domain types (`Priority`, `TaskStatus`)—use these for consistent types when changing UI logic.
- **Backend**: `backend/main.ts` composes routes with `OpenAPIHono` and mounts `routes/tasks.ts` and `routes/auth/*`. `backend/main_std_routing.ts` shows a lower-level, single-file example of the same API.
- **Data layer**: `backend/db/` contains Drizzle setup and migrations. Migrations live in `backend/db/migrations` and are applied at boot by scripts or via `deno task m:migrate`.

**Dev / Run commands**
- **Frontend (root)**: `npm run dev` (serves via Vite). Build: `npm run build`.
- **Backend (backend folder)**:
  - Start dev server: `cd backend && deno task dev` (grants `--allow-net --allow-read --allow-write --allow-env` and watches files).
  - Run migrations: `cd backend && deno task m:migrate`.
  - Reset DB (dev): `cd backend && deno task dev:reset` or use the `dev:reset` task shown in `backend/deno.json`.

**Important environment & runtime details**
- `JWT_SECRET` is read from environment in `backend/lib/auth.ts`. Default fallback is `dev-secret` for local dev. Provide a secure secret in production.
- Backend uses Deno with npm-scoped imports (e.g., `npm:@hono/zod-openapi`, `npm:drizzle-orm`). Edit `backend/deno.json` if you add tasks or pin versions.
- DB persistence: `backend/db/connection.ts`'s `saveDb()` is used after writes—be careful when changing that code (it persists to disk).

**Security & API conventions**
- Protected routes: `backend/routes/tasks.ts` applies `requireAuth` middleware for `*/api/tasks*`. The middleware expects an `Authorization: Bearer <token>` header and sets `user` into the Hono context on success.
- Frontend stores tokens in `localStorage` under `accessToken` (see `src/TaskApp.tsx`). When testing auth flows, ensure tokens are present or remove the middleware temporarily.

**Patterns and project-specific conventions**
- Prefer Hono route modules in `backend/routes/*` that export route instances (see `tasks.ts`, `auth/login.ts`). Keep route logic in the route file and DB logic in `backend/db/*`.
- Two server styles coexist: `OpenAPIHono` composition (`backend/main.ts`) and a standalone `Deno.serve` example (`backend/main_std_routing.ts`). Use `main.ts` for production-like behavior and OpenAPI generation.
- Frontend API base: code expects `const API = "http://localhost:8000/api"` in `src/TaskApp.tsx` — update tests or environment-aware loaders if you change backend host/port.
- Types are centralized in `src/taskReducer.ts`. Reuse these types when changing UI behavior to avoid mismatches with backend payload shapes.

**Files to look at when making changes**
- Backend: `backend/main.ts`, `backend/main_std_routing.ts`, `backend/routes/tasks.ts`, `backend/lib/auth.ts`, `backend/db/*` (esp. `drizzle.ts`, `schema.ts`, `migrations/`).
- Frontend: `src/TaskApp.tsx`, `src/taskReducer.ts`, `src/Login.tsx` (auth flows), `src/main.tsx`.

**Examples (quick actionable snippets)**
- Start both services (zsh):
```bash
# in terminal A
npm run dev
# in terminal B
cd backend && deno task dev
```
- Run migrations (zsh):
```bash
cd backend && deno task m:migrate
```
- Test a protected API call (zsh, using dev secret):
```bash
export JWT_SECRET=dev-secret
curl -H "Authorization: Bearer <token>" http://localhost:8000/api/tasks
```

**What to avoid editing casually**
- Avoid changing `backend/db/connection.ts` or `saveDb()` without understanding how the DB file is written and when migrations run.
- Do not remove `requireAuth` from `tasks.ts` without updating frontend authentication flows and tests.

**If you add features**
- Add route modules under `backend/routes/` and mount them in `backend/main.ts`.
- Add Drizzle migrations under `backend/db/migrations` and run `deno task m:migrate`.

If any part of this file is unclear or you want more detail about running or testing specific flows (auth, migrations, or OpenAPI generation), tell me which area to expand. 