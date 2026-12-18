# Crystal People (Lite)

Monthly performance check-in tool for **Crystal Group (Cold Chain Solution Company)** covering a 20-employee operations team with Manager & Employee roles, Supabase Postgres persistence, and grounded AI coaching.

## Features

- **Simple Hardcoded Login (`/`):** 1-click access or email/passcode (`1234`) sign-in for Manager (`Vikram Nair`) and all 20 employees across 5 operational departments.
- **Manager Console (`/manager`):**
  - Searchable, filterable 20-employee roster (`Pending`, `Done`, `Flagged`).
  - Monthly 1–5 rubric scoring across **Output Quality**, **Attendance**, and **Teamwork** + written feedback (`POST /api/reviews`).
  - **AI Review Coach (`POST /api/ai/coach`):** Detects score–comment mismatches and drafts trajectory-aware feedback grounded in prior Supabase check-ins.
  - **AI Team Pulse (`POST /api/ai/team-pulse`):** Synthesizes all 20 employees' multi-month reviews into attention signals, top momentum, and department themes.
- **Employee Dashboard (`/employee`):**
  - Dimension averages, month-over-month deltas, SVG progression chart, and a chronological feedback timeline with exact Supabase timestamps.
  - **Personal Growth Brief (`POST /api/ai/employee-brief`):** Converts historical reviews into strengths and concrete next-month actions.

## Setup

### 1. Install dependencies
```bash
npm install
```

### 2. Provision Supabase
1. Create a project at [supabase.com](https://supabase.com).
2. Open the Supabase SQL Editor and run [`supabase/schema.sql`](./supabase/schema.sql).
3. Run [`supabase/seed.sql`](./supabase/seed.sql) (seeds 1 manager, 20 employees, and 71 historical monthly reviews across `2026-09`–`2026-12`), or use `npm run db:seed` after setting `.env.local`.

### 3. Configure environment variables
Copy `.env.example` to `.env.local`:
```bash
cp .env.example .env.local
```
Fill in:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `GEMINI_API_KEY` (free key from [Google AI Studio](https://aistudio.google.com/apikey)) — or `GROQ_API_KEY` as a free fallback.

### 4. Run locally & verify
```bash
npm run dev       # http://localhost:3000
npm run typecheck
npm run lint
npm test
npm run build
```

## Documentation
- [One-Page Technical Document](./docs/TECHNICAL_DOCUMENT.md)
- [AI Design Rationale & Improvements Note](./docs/AI_RATIONALE_NOTE.md)
