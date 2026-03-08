# CLAUDE.md — Seraph SEO

This file gives Claude context about the project. Keep it up to date as the codebase evolves.

---

## Architecture Overview

Seraph SEO is a **localhost Next.js 15 dashboard** for managing SEO content on De Saak's self-hosted WordPress site. It has three modes: **Generate** (write new articles), **Refine** (improve coworker drafts), and **Audit** (score all published pages).

Key principle: **scripts lead, AI augments.** Scoring, fetching, and caching are deterministic code. AI only runs when a user explicitly triggers it.

Full details → [docs/architecture.md](docs/architecture.md)

**External integrations (all via connectors):**
- WordPress REST API v2 + Application Passwords → read/write posts, pages, ACF types, Yoast meta
- Google Search Console API (googleapis, OAuth2) → clicks, impressions, CTR, position per URL
- Vercel AI SDK → Claude (default) + OpenAI, switchable per request

**Local persistence:** SQLite via Drizzle ORM + better-sqlite3 (`seraph.db`)
**Background jobs:** node-cron polling `audit_queue` table every 60s

---

## Folder Layout

```
src/
├── app/                    # Next.js App Router — pages and API routes
│   ├── layout.tsx          # Root layout — Nav + max-w-7xl container, starts audit scheduler
│   ├── globals.css         # Tailwind base styles
│   ├── page.tsx            # Dashboard overview
│   ├── audit/              # Audit list + drill-down
│   ├── generate/           # Generate mode flow
│   ├── refine/             # Refine mode flow
│   ├── settings/           # Knowledge base editor + connector health
│   └── api/                # Route Handlers (internal API only)
│       ├── audit/
│       ├── generate/
│       ├── refine/
│       ├── wordpress/
│       ├── gsc/
│       ├── settings/
│       └── usage/
├── components/             # Shared React components (used in 2+ places)
│   ├── nav.tsx             # Top navigation bar
│   ├── connector-badge.tsx # ConnectorStatus badge (ok/error/unconfigured)
│   ├── score-chip.tsx      # Score chip (0–20, red/amber/green)
│   └── ui/                 # shadcn/ui primitives (button, card, table, badge, etc.)
├── connectors/             # External integrations (pluggable)
│   ├── registry.ts         # Register all connectors here
│   ├── wordpress/          # client.ts + index.ts (self-registers)
│   ├── gsc/                # client.ts + index.ts (self-registers)
│   └── ai/                 # providers.ts + index.ts (self-registers)
├── lib/
│   ├── utils.ts            # shadcn cn() utility
│   ├── ai/                 # guardrail.ts, context.ts, structured.ts
│   ├── scoring/            # 5 scoring dimensions (pure data, no AI)
│   └── jobs/               # audit-scheduler.ts (node-cron)
└── db/
    ├── index.ts            # Drizzle client init (better-sqlite3 singleton)
    ├── schema.ts           # All 8 table definitions
    └── migrations/         # drizzle-kit generated
```

---

## Design Style Guide

**Tech stack:** Next.js 15 (App Router), Tailwind CSS, shadcn/ui

**Visual style:**
- Clean, data-dense dashboard — the content and scores are the star, not the UI chrome
- Use shadcn/ui components for all interactive elements (buttons, inputs, cards, tables, badges)
- Desktop-first layout (this is a localhost tool, always used on a monitor)
- No dark mode for MVP — light mode only
- Neutral gray palette; use color only for status signals (red = failing score, amber = warning, green = passing)

**Component patterns:**
- shadcn/ui for all interactive elements (Button, Input, Card, Table, Badge, Tabs, Dialog)
- Tailwind for layout, spacing, and custom one-off styles
- Keep components small and focused — one responsibility per component
- Co-locate page-specific components with their page file; only promote to `src/components/` if used in 2+ places
- No CSS modules, no styled-components — Tailwind only

**UX principles:**
- Data from SQLite loads instantly — avoid unnecessary loading skeletons for local reads
- AI operations show a clear loading state with the operation name (e.g. "Generating article concept…")
- Destructive or irreversible actions (publish to WordPress, overwrite existing post) require an explicit confirmation dialog
- Audit list default sort: lowest score first — worst pages immediately visible
- Errors show what went wrong and what to do next (e.g. "WordPress connection failed — check WP_APP_PASSWORD in .env.local")

**Copy tone:**
- UI labels in English, content output in Dutch (`nl_NL` by default)
- Direct and brief — "Publish to WordPress", not "Click here to publish your article to your WordPress website"
- Error messages are diagnostic, not apologetic — tell the user what failed and how to fix it

---

## Constraints and Policies

**Never do these:**
- Do not call AI in scoring, fetching, or caching operations — only when the user explicitly triggers Generate, Refine, or "Get Recommendations"
- Do not commit `.env.local` or `seraph.db` — these contain secrets and real site data
- Do not hardcode De Saak-specific content (company name, keywords, tone) anywhere in code — all context comes from the `knowledge_base` table via `context.ts`
- Do not write or update Elementor pages — only posts and ACF post types are in scope
- Do not push articles to WordPress as `publish` status directly — always push as `draft` first; the user promotes to published
- Do not add new external integrations as ad-hoc API calls — they must be implemented as connectors in `src/connectors/` implementing `{ connect, test, disconnect, getStatus }`
- Do not use `any` in TypeScript — use proper types or `unknown` with guards
- Do not skip the guardrail — every AI call must go through `src/lib/ai/guardrail.ts`
- Do not silently swallow errors in connector `testConnection()` — the `catch` block in `client.ts` must log `console.error(e)` before returning `false`, and the `catch` block in `index.ts` must also log `console.error(e)` before returning `'error'`; silent swallows make connector failures nearly impossible to diagnose
- Do not invent new env var names without checking what the connector code actually reads — always verify the exact variable name used in `client.ts` before adding it to `.env.local` and `.env.example`

**Always do these:**
- Use `generateObject` with a Zod schema for any AI call that returns structured data (outlines, Yoast fields, recommendations, concepts)
- Run the same scoring checks against AI-generated content before showing it to the user (self-verify)
- Log token usage to `token_usage` table after every AI call
- Use the connector interface for all external integrations
- When a connector reports "error" status and the cause is unclear, add `console.error(e)` to the inner `catch` in `client.ts` and the outer `catch` in `index.ts` — the raw error message (e.g. a 403 from Google, a DNS failure, a 404 from WordPress) will appear in the `npm run dev` terminal and immediately identifies the root cause

---

## Repository Etiquette

**Branches:**
- `main` — always stable and runnable, only merged into via feature branches
- `feature/[name]` — one branch per feature (e.g. `feature/audit-scaffold`)
- `fix/[name]` — bug fixes

**Commit format (Conventional Commits):**
```
feat: add GSC performance scoring dimension
fix: correct Yoast meta field key for focus keyword
chore: generate drizzle migration for token_usage table
docs: update project_status with audit scaffold progress
refactor: extract scoring logic into separate dimension files
```

**What to never commit:**
- `.env.local` (secrets)
- `seraph.db`, `seraph.db-shm`, `seraph.db-wal` (local data)
- `node_modules/`, `.next/`

**`.env.example` must stay updated** — whenever a new env var is added, add it to `.env.example` with a comment explaining its purpose.

**Milestone tags:** When an MVP/V1/V2 milestone is complete, tag the commit as a GitHub release (e.g. `v0.1.0-mvp`).

---

## Skills & Slash Commands

### Skills (use these for git and feature work)

| Skill | When to use |
|---|---|
| `/commit` | Commit current changes with a conventional commit message |
| `/commit-push-pr` | Commit, push branch, and open a GitHub PR in one flow |
| `/feature-dev` | Start a new feature — creates the branch, scaffolds the work, and tracks progress |

### Slash Commands (project-specific)

| Command | When to use |
|---|---|
| `/update-docs-and-commit` | **End of every session** — sync docs, update CLAUDE.md, update changelog, commit and push everything |

---

## Frequently Used Commands

```bash
# Development
npm run dev                        # Start dashboard on http://localhost:3000

# Database
npx drizzle-kit generate           # Generate migration after schema change
npx drizzle-kit migrate            # Apply pending migrations to seraph.db
npx drizzle-kit studio             # Open visual DB browser at localhost:4983

# Type checking
npx tsc --noEmit                   # Type check without building

# Build check
npm run build                      # Verify production build compiles cleanly

# Git maintenance
git prune                          # Remove unreachable loose objects (safe, non-destructive)
```

---

## Windows Dev Environment

This project runs on Windows 11 with Git for Windows. Two environment-specific issues have already been resolved — do not undo them.

**Line endings — `.gitattributes` is intentional.**
Git on Windows emits `warning: LF will be replaced by CRLF` on every file touch if line endings are left unmanaged. The repo has a `.gitattributes` file with `* text=auto eol=lf` that forces LF on all text files. Do not remove or modify this file.

**Subagent git commands — prefer `git -C` over `cd && git`.**
Claude Code's permission system checks the full Bash command string against the allow list. A compound command like `cd "path" && git status` will be blocked unless `"Bash(cd*)"` is in the allow list, because the string no longer starts with `git`. To avoid this entirely, agents and scripts should use `git -C "/absolute/path" <command>` instead — this keeps `git` as the first token and works regardless of the allow list entry for `cd`.

Example — preferred form:
```bash
git -C "c:/Users/Wons/Documents/Personal Work/Seraph-SEO" status
```

---

## Testing & Verifying

No automated test suite in MVP. Use these commands to verify the codebase is healthy before committing or merging.

**Type check — run this before every commit:**
```bash
npx tsc --noEmit
```
Zero errors required. Do not commit code with type errors.

**Build check — run before merging to `main`:**
```bash
npm run build
```
Must compile cleanly. Catches import errors, missing env vars referenced at build time, and RSC/client boundary violations.

**Lint:**
```bash
npm run lint
```
ESLint with Next.js rules. Fix all warnings in files you touched before committing.

**Schema integrity — run after any change to `src/db/schema.ts`:**
```bash
npx drizzle-kit generate    # generates new migration
npx drizzle-kit migrate     # applies it to seraph.db
npx drizzle-kit studio      # visually verify the table structure looks correct
```

**Connector health — run after changing any connector:**
```bash
# With the dev server running:
curl http://localhost:3000/api/settings/connectors
# Expected: { "wordpress": "ok", "gsc": "ok", "ai": "ok" }
```

**Guardrail check — run after changing `guardrail.ts`:**
```bash
# Set DAILY_TOKEN_LIMIT=1 in .env.local, then trigger any AI call.
# Expected: 429 response with a clear error message.
# Reset DAILY_TOKEN_LIMIT to normal value after.
```

**Zod schema check — run after changing any `generateObject` call:**
Confirm the returned object matches its Zod schema by logging `result.object` and checking TypeScript infers the correct type with no `as` casts.

---

## Keeping Docs Up to Date

Docs rot fast. These are the rules for keeping them accurate:

| When you… | Update… |
|---|---|
| Add a new file or folder | `CLAUDE.md` → Folder Layout |
| Add a new connector | `CLAUDE.md` → Architecture Overview + Folder Layout; `docs/architecture.md` → Connectors table |
| Add a new env var | `.env.example` + `docs/project_spec.md` → Environment Variables |
| Change the DB schema | `docs/project_spec.md` → Database Schema; `docs/architecture.md` → Scoring System Detail (if scoring changes) |
| Add a new API route | `docs/project_spec.md` → API Design table |
| Complete a milestone checklist item | `docs/project_status.md` → check the box; update Current Phase if milestone is done |
| Ship a release | `docs/changelog.md` → add entry under new version header |
| Make a significant architectural decision | `docs/architecture.md` → Key Design Decisions |

**Rule of thumb:** if a future Claude session reading only `CLAUDE.md` and the docs would be confused or misled by a change you just made, update the docs in the same commit.

---

## Issue Workflow

When working on a GitHub issue (via parallel agents or directly), follow this sequence in order:

1. **Fix** — apply the code change
2. **Comment on the issue** — describe what was wrong and what changed (`gh issue comment <n> --body "..."`)
3. **Test** — run `npx tsc --noEmit`; verify the fix is sound before committing
4. **Commit** — create a conventional commit scoped to the issue (e.g. `fix: correct WP_URL env var name — closes #1`)
5. **Update the issue** — post a follow-up comment confirming the fix is committed and tests pass; then close the issue (`gh issue close <n>`)

---

## Subagents

Custom agents in `.claude/agents/`. Invoke via the Agent tool with `subagent_type` matching the agent name, or mention the agent by name in your request.

| Agent | When to use |
|---|---|
| `changelog-updater` | After completing a feature, fixing a bug, or making significant changes — reads git history and writes a changelog entry, ticks off project_status items |
| `frontend-tester` | After building or changing any UI page or flow — auto-detects Playwright setup, runs tests, reports pass/fail with specific failure details |
| `retro-agent` | End of a development session or after a tricky feature — reflects on what was learned, updates CLAUDE.md constraints and architecture docs with discoveries |

---

## Documentation

> **End of every session: run `/update-docs-and-commit`** — syncs all docs, updates CLAUDE.md for any structural changes, updates the changelog, and commits + pushes everything.

| Document | Purpose |
|---|---|
| [docs/project_spec.md](docs/project_spec.md) | Full product requirements + technical design (PRD + EDD) |
| [docs/architecture.md](docs/architecture.md) | System diagram, layer descriptions, key design decisions |
| [docs/changelog.md](docs/changelog.md) | Version history and notable changes |
| [docs/project_status.md](docs/project_status.md) | Current milestone progress and open blockers |


