# Chrono-Hub

AI-powered deadline companion for students and professionals — built with React, Express, PostgreSQL, and Gemini AI.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/deadline-ai run dev` — run the frontend (port auto via $PORT)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL`, `GEMINI_API_KEY`, `SESSION_SECRET`

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite + Tailwind CSS v4
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- AI: Google Gemini (`@google/genai ^1.44.0`)
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)
- Icons: Lucide React
- Font: Inter (Google Fonts, variable optical sizing)

## Where things live

- `artifacts/deadline-ai/src/` — React frontend (pages, components, hooks)
- `artifacts/deadline-ai/src/index.css` — design system, CSS variables, utilities
- `artifacts/deadline-ai/src/components/layout/sidebar.tsx` — Chrono-Hub branding, nav
- `artifacts/deadline-ai/src/pages/` — 5 pages: home, tasks, analysis, planner, insights
- `artifacts/api-server/src/routes/` — Express routes (`tasks.ts`, `ai.ts`)
- `lib/db/` — Drizzle schema & migrations
- `lib/api-spec/` — OpenAPI spec (source of truth for API contract)
- `lib/api-client-react/` — generated React Query hooks (do not edit manually)

## Architecture decisions

- Contract-first API: OpenAPI spec → Orval → generated hooks + Zod schemas. Run `codegen` after any spec change.
- `tasks/summary` and `tasks/today` routes are registered **before** `/tasks/:id` in Express to avoid wildcard capture.
- Gemini 429/503 responses are transient (rate-limit / high demand) — not code bugs. The UI shows a spinner and retries automatically via React Query.
- `GEMINI_API_KEY` is used directly from env — do **not** use `AI_INTEGRATIONS_GEMINI_*` vars.
- Query key invalidation uses the generated `getGet*QueryKey()` functions — never string arrays.

## Product

**5 modules:**
1. **Overview** — daily greeting from Gemini, stats (completed/pending/overdue/critical), today's task list
2. **Tasks** — full CRUD with search, priority filter, status filter, inline complete/delete
3. **Analysis** — select a pending task → Gemini returns urgency, risk, priority score, completion odds, recommended start time, action steps, motivational insight
4. **Planner** — ordered today list + upcoming 7-day timeline with relative timestamps
5. **Insights** — productivity score ring, weekly trend, completion stats, Gemini suggestions

## Design system

- **Palette:** Carbon Black (`222 20% 5%`) background, graphite cards (`220 16% 10%`), muted slate-blue primary (`215 50% 58%`)
- **Typography:** Inter variable, `font-light` display headings, `text-[11px] uppercase tracking-widest` section labels, `tabular-nums` for numbers
- **Cards:** `surface` (flat border) and `surface-elevated` (shadow + inset highlight)
- **No purple, neon, or cyberpunk effects.** Carbon Black + Graphite + Titanium language only.

## User preferences

- Premium, handcrafted dark UI — no templates, no gradients, no glow effects
- No emojis in the interface
- Inter font throughout
- Lucide icons only

## Gotchas

- After any API spec change: run `pnpm --filter @workspace/api-spec run codegen` before touching frontend hooks
- If `@workspace/db` exports are stale after lib changes: run `pnpm run typecheck:libs`
- Gemini 429/503 on Insights/Analysis = transient rate-limit. Not a bug.
- The analysis page shows only non-completed tasks (filters by `completed: false`)

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
