# Changelog

All notable changes to Seraph SEO are documented here.
Format: `[version] - YYYY-MM-DD` with sections: Added, Changed, Fixed, Removed.

---

## [v0.1.0-mvp] - 2026-03-08

### Added

**Infrastructure**
- Next.js 15 (App Router) project with TypeScript strict mode, Tailwind CSS, shadcn/ui
- SQLite database via Drizzle ORM + better-sqlite3 — 8 tables: `knowledge_base`, `pages`, `gsc_cache`, `page_scores`, `ai_recommendations`, `article_drafts`, `audit_queue`, `token_usage`
- `.env.example` with all 12 environment variables documented
- `drizzle.config.ts` + initial migration (`0000_clever_warlock.sql`)

**Connectors** (`src/connectors/`)
- `wordpress/` — Application Passwords auth, REST API v2: fetch all posts/pages/ACF types, create/update posts with Yoast meta fields
- `gsc/` — OAuth2 flow via `googleapis`, `searchanalytics.query()` wrappers for page-level and site-level performance
- `ai/` — Vercel AI SDK multi-provider: Claude Sonnet (default) + OpenAI GPT-4o, switchable via `DEFAULT_AI_PROVIDER`
- `registry.ts` — connector registry with self-registration pattern

**AI Infrastructure** (`src/lib/ai/`)
- `guardrail.ts` — pre-call daily token budget check + post-call usage logging to `token_usage` table; throws `TokenLimitError` (→ 429) when limit exceeded
- `context.ts` — assembles De Saak system prompt from `knowledge_base` table; in-memory cache invalidated on KB update
- `structured.ts` — all Zod schemas (`ArticleConcept`, `ArticleOutput`, `RefinedArticle`, `AuditRecommendations`) + `generateObject`/`generateText` wrappers

**Scoring Library** (`src/lib/scoring/`)
- `gsc.ts` — GSC performance score 0–20 (impressions, clicks, avg position, CTR vs site avg)
- `meta.ts` — meta completeness score 0–20 (focus keyword, meta description ≥120 chars, SEO title)
- `structure.ts` — content structure score 0–20 (word count 300/600, H1 count, H2 count, keyword in H1)
- `technical.ts` — technical score 0–20 (indexed, canonical set, no noindex)
- `linking.ts` — internal linking score 0–20 (inbound link count, tiered 0/5/10/15/20)
- `index.ts` — `scoreAll()` orchestrator returning `ScoringResult` with all 5 dimensions

**Background Jobs** (`src/lib/jobs/`)
- `audit-scheduler.ts` — node-cron job every 60s: picks up pending `audit_queue` entries, syncs WP posts, fetches/caches GSC data (24h TTL), runs all 5 scoring dimensions, stores results in `page_scores`

**Shared Components** (`src/components/`)
- `nav.tsx` — top navigation bar with active-link highlighting
- `connector-badge.tsx` — status badge: Connected (green) / Error (red) / Not configured (gray)
- `score-chip.tsx` — colored score chip (red <40%, amber 40–70%, green ≥70%)

**API Routes** (`src/app/api/`)
- `POST /api/audit` — queue audit scaffold job
- `GET /api/audit` — all page scores sorted by total_score ASC; `?progress` returns latest job status
- `GET /api/audit/[postId]` — full score breakdown + GSC data + existing AI recommendations
- `POST /api/audit/[postId]/recommend` — generate AI recommendations on demand; self-verifies output
- `POST /api/generate/research` — GSC research + AI article concept proposal
- `POST /api/generate/write` — full article from approved concept; self-verifies output
- `POST /api/refine` — pre-AI checklist + AI refinement; self-verifies output
- `GET /api/wordpress/posts` — paginated WP post list
- `POST /api/wordpress/posts` — create WP post as draft
- `GET /api/wordpress/posts/[id]` — single WP post with Yoast meta
- `PUT /api/wordpress/posts/[id]` — update WP post + Yoast meta
- `GET /api/gsc/auth` — OAuth2 callback; stores refresh token in `.env.local`
- `GET /api/gsc/performance` — GSC data for one URL or site-wide
- `GET /api/settings/knowledge-base` — read knowledge base record
- `PUT /api/settings/knowledge-base` — update knowledge base, invalidates context cache
- `GET /api/settings/connectors` — health check all 3 connectors
- `GET /api/usage/tokens` — today's token usage + 30-day history

**Pages** (`src/app/`)
- `/` — Dashboard: connector status cards, token usage progress bar, mode quick-links
- `/audit` — Sortable audit table (worst-first), filter bar, Re-sync button with progress polling
- `/audit/[postId]` — Per-dimension score breakdown with explanations, AI recommendations on demand
- `/generate` — 4-step flow: topic input → concept review (editable) → split-pane HTML editor → publish
- `/refine` — 4-step flow: paste draft → pre-AI checklist → before/after diff + Yoast fields → publish
- `/settings` — Knowledge base form (all fields editable) + connector health table with test buttons

---

## [Unreleased]

### Added
- `project_spec.md` — full product requirements and technical design
- `architecture.md` — system diagram and layer documentation
- `CLAUDE.md` — AI assistant context and project conventions
- `project_status.md` — current milestone tracker
- `changelog.md` — this file
- Issue Workflow section to `CLAUDE.md` — documents the fix → comment → test → commit → close sequence for GitHub issues

### Fixed
- WordPress connector used `WP_BASE_URL` env var name instead of `WP_URL` as documented in `.env.example` and `project_spec.md` — renamed throughout `src/connectors/wordpress/client.ts` (closes #1)
- GSC OAuth2 client incorrectly required `GOOGLE_REDIRECT_URI` at all times — the variable is now optional and defaults to an empty string, as it is only needed during the initial authorization code exchange, not when authenticating with a stored refresh token (closes #2)

---

<!-- Template for future entries:

## [v0.x.x] - YYYY-MM-DD

### Added
-

### Changed
-

### Fixed
-

### Removed
-

-->
