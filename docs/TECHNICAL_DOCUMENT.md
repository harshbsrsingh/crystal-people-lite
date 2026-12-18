# Crystal People (Lite) — Technical Architecture Document

**Client:** Crystal Group (Cold Chain Solution Company) · **Scope:** 20-employee monthly performance check-in prototype  
**Stack:** Next.js 16 (App Router, TypeScript) · React 19 · Tailwind CSS v4 · Supabase (PostgreSQL) · Google Gemini API (`@google/genai`, `gemini-3.5-flash-lite` Free Tier with automatic fallback) with Groq (`llama-3.3-70b-versatile`) fallback · Zod

---

## 1. System Overview & Role Boundaries

Crystal People (Lite) is a full-stack web application structured around two distinct user roles backed by server-enforced session scoping:

- **Simple Login (`/`, `/api/auth/*`):** Hardcoded 21-user directory (1 Operations Manager + 20 Cold Chain employees across Cold Storage, Fleet & Dispatch, Refrigeration Engineering, Quality & Compliance, and Client Operations) with HTTP-only session cookies (`crystal_people_session`).
- **Manager Console (`/manager`):** Displays monthly cycle completion (`reviewed/20`), team and dimension averages, early-warning trajectory flags, a searchable/filterable 20-employee roster, a 1–5 rubric review form (`Output Quality`, `Attendance`, `Teamwork`, live delta vs. prior month, written comment, Save & Next Pending), a **20-employee × 4-month Team Matrix** heatmap, CSV export, **AI Feedback & Alignment Coach**, and **AI Team Pulse**.
- **Employee Portal (`/employee`):** Strictly scoped server-side to `session.id`. Renders dimension average bars, an interactive SVG multi-month progression chart, an **AI Personal Growth Brief**, a searchable chronological feedback timeline with Supabase timestamps, and print summary support.

---

## 2. Database Schema (`supabase/schema.sql`)

Persistence lives in PostgreSQL via Supabase with two normalized tables:

1. **`public.employees`** — Canonical 21-member roster (`id`, `name`, `email`, `role`, `title`, `department`, `location`, `created_at`).
2. **`public.monthly_reviews`** — One row per employee monthly check-in:
   - Keys & attribution: `id` (`uuid`), `employee_id` (FK), `employee_name`, `manager_id` (FK), `manager_name`, `review_month` (`YYYY-MM` regex-validated).
   - Scores: `output_quality`, `attendance`, `teamwork` (`smallint` constrained `1..5`), plus Postgres-computed `overall_score` (`NUMERIC(3,2) GENERATED ALWAYS AS (ROUND((output_quality + attendance + teamwork)::numeric / 3, 2)) STORED`).
   - Feedback & audit: `comment` (`>= 3` trimmed chars), `ai_coaching_used` (`boolean`), `created_at`, `updated_at` (trigger-maintained), and `UNIQUE (employee_id, review_month)` to guarantee clean idempotent monthly upserts.
   - Indexes on `(employee_id, review_month DESC)`, `(review_month DESC, created_at DESC)`, and `(manager_id)` support employee timeline lookups, monthly rollups, and foreign-key joins.

---

## 3. API & AI Integration Architecture

All database operations and LLM requests execute exclusively inside Next.js Route Handlers so credentials (`SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, `GROQ_API_KEY`) never reach the client bundle:

| Endpoint | Role Guard | Responsibility |
|---|---|---|
| `GET / POST /api/reviews` | Manager (all) / Employee (self only on `GET`) | Zod-validated Supabase reads and idempotent monthly upserts |
| `POST /api/ai/coach` | Manager only | Evaluates draft comment vs. 1–5 scores and prior Supabase history (`response_format` JSON schema) |
| `POST /api/ai/team-pulse` | Manager only | Synthesizes all 20 employees' multi-month rows into attention signals, momentum, and dept themes |
| `POST /api/ai/employee-brief` | Authenticated (self-scoped for employees) | Converts full score/comment timeline into strengths and next-month concrete actions |

Every AI call sets `store: false`, enforces a strict JSON Schema (`response_format`), and parses outputs through Zod before returning to the UI. If an AI key is absent or rate-limited, the endpoint returns a clear `503` setup status rather than fabricating responses.

---

## 4. Security & Prototype-to-Production Path

- **Current Prototype Trade-off:** Because the specification requires hardcoded accounts without a full auth system, Row Level Security is enabled with prototype policies and role isolation is enforced by Next.js Route Handlers checking the HTTP-only session cookie.
- **Production Upgrade:** Replace hardcoded login with Supabase Auth (email/SSO), issue JWTs carrying `employee_id` and `role` claims, and scope RLS policies directly to `auth.uid()` (`employees.id = auth.uid()` for employee reads; `manager_id = auth.uid()` for manager writes).
