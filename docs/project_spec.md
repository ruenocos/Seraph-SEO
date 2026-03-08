# Seraph SEO — Project Outline

---

# Part 1: Product Requirements

## Product Purpose

Seraph SEO is a localhost dashboard that helps De Saak's content team write, refine, and audit SEO content for their self-hosted Dutch WordPress website. It combines real Google Search Console performance data with AI-assisted writing (Claude/OpenAI) so that non-SEO-expert team members can produce well-optimized Dutch content without deep technical SEO knowledge. The tool is built solo-first but architected for future multi-user expansion.

---

## Who Is the Product For?

**Primary user:** A single content manager at De Saak who:
- Receives raw article drafts from coworkers in Word documents or plain text
- Publishes content to a self-hosted WordPress site using Yoast SEO
- Does not have deep SEO expertise and wants data + AI to guide decisions
- Writes primarily in Dutch (nl_NL)
- Works alone but may eventually share the tool with one or two coworkers

---

## What Problems Does It Solve?

1. **Writing new content is slow** — keyword research, meta writing, and content structuring are separate manual steps with no unified tooling.
2. **Coworker drafts arrive unstructured** — raw Word documents have no heading hierarchy, no keywords, no meta — requiring significant manual rework before publishing.
3. **No visibility into underperforming pages** — there is no quick way to see which existing published pages have poor SEO scores and what specifically needs to be fixed.
4. **No system for prioritizing content work** — without data, it's unclear which pages to fix first or what topics to write about next.

---

## What Does the Product Do?

- Pulls all published WordPress posts, pages, and ACF custom post types (discovered dynamically via REST API) into a unified dashboard
- Cross-references every URL with real Google Search Console performance data (clicks, impressions, CTR, average position)
- Scores each page 0–100 across 5 SEO dimensions using only data checks — no AI cost for bulk scoring
- Provides AI-assisted writing and refinement with De Saak's brand context pre-loaded into every prompt
- Pushes finished content directly to WordPress with all Yoast SEO fields pre-filled
- Tracks AI token usage per operation with a configurable daily spend guardrail

---

## Product Functionality — Three Modes

### Mode 1: Generate
User wants to write a new article from scratch.

1. User navigates to `/generate`, enters a topic (e.g. "boekhouding voor zzp'ers") and an optional keyword
2. Tool queries GSC to check if De Saak already covers this topic and what related queries are getting impressions
3. AI (Claude, with De Saak knowledge base loaded) proposes an article concept: suggested target keyword, SEO title, meta description, and H2/H3 outline
4. User reviews the proposal in a card UI, can edit keyword/title/outline before approving
5. User clicks "Write Article" — AI writes the full Dutch article with correct heading hierarchy (H1 → H2 → H3), focus keyword in H1 and first paragraph, internal link placeholder markers, and all Yoast fields pre-filled
6. User reviews the article in a split-pane editor (raw content left, rendered preview right), makes manual edits
7. User clicks "Publish to WordPress" — article is pushed to WordPress as a **draft** via REST API; user can promote to Published from within the tool or from WP directly

### Mode 2: Refine
User has a coworker's raw draft and wants to turn it into a publish-ready article.

1. User navigates to `/refine`, pastes raw text (plain text or Word paste) into a large text area
2. User optionally provides a target keyword and any context notes
3. Tool runs a pre-AI checklist: detects word count, heading structure, existing keyword presence, and missing Yoast fields — displays results as a summary card
4. AI restructures the content: corrects H1/H2/H3 hierarchy, rewrites weak or thin sections, ensures keyword appears in title, first 100 words, and at least one H2, rewrites in De Saak's brand tone (Dutch)
5. AI fills all Yoast SEO fields: focus keyword, SEO title, meta description, canonical URL
6. User sees a before/after diff view — original on the left, refined on the right — with changed sections highlighted
7. User approves (or makes edits), then publishes to WordPress as a new post or as an update to an existing post (selectable via dropdown)

### Mode 3: Audit
User wants to see which pages need attention and what's wrong with them.

**Initial Scaffold (background, no AI):**
1. On first open of the Audit tab (or via manual "Re-sync" button), tool triggers an audit scaffold job
2. Job runs in the background via node-cron — user sees a progress bar and can navigate away
3. Job fetches all published posts, pages, and ACF custom post types from WordPress REST API
4. Job fetches 90 days of GSC data per URL (clicks, impressions, CTR, avg position, top queries)
5. Job runs 5 data-only scoring checks per page and stores results in SQLite

**Audit List View (`/audit`):**
- Default view: table sorted lowest total score → highest, so worst pages are at the top
- Each row shows: page title, URL, post type, total score (0–100), and 5 dimension score chips
- Filter bar: filter by post type, score range, or specific failing dimension
- Column headers are sortable

**Drill-Down View (`/audit/[postId]`):**
- Shows full score breakdown with per-dimension explanation (e.g. "Meta Completeness: 8/20 — missing meta description and focus keyword")
- "Get AI Recommendations" button — only here does AI get invoked; generates prioritized fix list with specific copy suggestions (e.g. suggested meta description text)
- Quick-action buttons: "Open in Refine", "Edit in WordPress"

---

## Scoring System (0–100, 5 × 20 points each)

All dimensions are pure data checks. No AI is called during scoring.

| Dimension | Points | What It Checks |
|---|---|---|
| GSC Performance | 0–20 | Clicks (last 90d), avg position, impressions, CTR vs site average |
| Meta Completeness | 0–20 | Yoast focus keyword present, meta description present and ≥120 chars, SEO title present |
| Content Structure | 0–20 | Word count ≥300, has exactly one H1, has ≥2 H2s, focus keyword appears in H1 |
| Technical | 0–20 | Page indexed (from GSC coverage), canonical URL set, no `noindex` robots meta |
| Internal Linking | 0–20 | Number of other published pages on the site that link to this URL (WP link scan) |

---

## De Saak Knowledge Base

A single editable record in SQLite, loaded into every AI prompt. Editable via `/settings`.

Fields:
- Company description (what De Saak does, who they serve)
- Brand tone (e.g. "professioneel maar toegankelijk, geen jargon")
- Target audience (e.g. "zzp'ers en mkb-ondernemers in Nederland")
- Core service topics (JSON array, e.g. ["boekhouding", "belastingaangifte", "loonadministratie"])
- Main keywords (JSON array of priority keywords)
- Competitors (JSON array of competitor domains)
- Output language (default: `nl_NL`, multi-language support planned for V2)

---

## Jobs to Be Done & Roadmap

### MVP — Core Workflow
- [ ] Connect to De Saak WordPress via REST API + Application Passwords
- [ ] Connect to Google Search Console via OAuth2
- [ ] Audit mode: scaffold + 5-dimension scoring dashboard with sortable list
- [ ] Audit mode: per-page drill-down with AI recommendations (on demand)
- [ ] Refine mode: paste draft → pre-AI checklist → AI refinement → diff view → push to WP
- [ ] Generate mode: topic input → GSC research → AI concept proposal → AI full draft → push to WP
- [ ] De Saak knowledge base: editable profile loaded into every AI call
- [ ] AI token usage tracking + configurable daily guardrail
- [ ] Multi-provider AI: Claude (default) + OpenAI, switchable per request
- [ ] Dutch-language output by default

### V1 — SEO Intelligence
- [ ] Keyword strategy module: cross-reference GSC impression data with DataForSEO/Keywords Everywhere search volume → generate ranked keyword opportunity list
- [ ] Content calendar: manual scheduling + AI-suggested publishing plan based on keyword gaps
- [ ] Competitor research: input competitor domain → fetch top ranking pages → identify content gaps vs De Saak's existing coverage
- [ ] V1 AI context: keyword strategy + content calendar are injected into Generate/Refine prompts

### V2 — Automation & Scale
- [ ] Automated internal linking: scheduled workflow scans all posts, suggests and optionally adds internal links
- [ ] Relevant image suggestions: Unsplash/Pexels API integration for non-stock images
- [ ] Onboarding conversation: first-open AI chat that builds the knowledge base by asking questions about De Saak
- [ ] Multi-language support: language selector dropdown (Dutch default, expandable)
- [ ] Multi-user support: basic authentication connector slot

---

# Part 2: Technical Design

## Tech Stack

| Layer | Choice | Reason |
|---|---|---|
| Language | TypeScript (strict) | Type safety critical for structured AI outputs and DB schema |
| Frontend Framework | Next.js 15 (App Router) | Full-stack: API routes + UI in one project, localhost-optimized |
| UI Components | Tailwind CSS + shadcn/ui | Fast to build dashboard UI, accessible, unstyled primitives |
| Database | SQLite via Drizzle ORM + better-sqlite3 | Local-first, zero config, fastest for ~10k rows, single file backup |
| Background Jobs | node-cron | Audit scaffold polling every 60s, no external services needed |
| AI SDK | Vercel AI SDK (`ai@4.x`) | Multi-provider abstraction (Claude + OpenAI), structured output via `generateObject`, token tracking built in |
| AI Providers | `@ai-sdk/anthropic` + `@ai-sdk/openai` | Claude default for writing quality; OpenAI as fallback/alternative |
| WordPress | WordPress REST API v2 + Application Passwords | Built-in WP 5.6+, no extra plugin needed |
| SEO Plugin | Yoast SEO (meta fields via WP REST API) | De Saak's existing plugin |
| Search Console | `googleapis` npm package | Official Google API client, OAuth2 flow |
| Package Manager | npm | Standard |

---

## Engineering Requirements

1. **Connector pattern** — Every external integration lives in `src/connectors/[name]/` and exports a standard interface: `{ connect, test, disconnect, getStatus }`. New connectors (DataForSEO, Semrush, multi-user auth) are added by creating a new folder and registering in `src/connectors/registry.ts`. No changes to existing connectors required.

2. **Data-first, AI-augments** — All audit scoring, data fetching, caching, and job scheduling are deterministic scripts. AI is only invoked when the user explicitly triggers a Generate, Refine, or "Get Recommendations" action. Bulk operations never call AI.

3. **Token guardrails** — Every AI call is routed through `src/lib/ai/guardrail.ts`, which reads today's token usage from SQLite, blocks the call if the daily limit is exceeded (default: 100k tokens/day, configurable in `.env.local`), and logs each call with token count + estimated cost in EUR to the `token_usage` table.

4. **Knowledge base injection** — `src/lib/ai/context.ts` assembles the De Saak system prompt on every AI call by loading the knowledge base record from SQLite. The assembled prompt is cached in memory for the session to avoid repeated DB reads.

5. **Structured AI outputs** — AI calls that return structured data (article outlines, Yoast field sets, audit recommendations, article concepts) use `generateObject` with Zod schemas. This guarantees type-safe, validated outputs before storage or display. Freeform text (article body) uses `generateText`.

6. **Language handling** — All AI prompts include an explicit instruction: `"Respond in Dutch (nl_NL)."` Language is stored as a field in the knowledge base record and injected by `context.ts`. Other languages can be added later by updating this field without code changes.

7. **Self-verifying outputs** — After AI generates Yoast fields, the app runs the same scoring check functions (`src/lib/scoring/meta.ts`, `src/lib/scoring/structure.ts`) against the AI output before presenting it to the user, flagging any fields that still fail the scoring criteria.

---

## Architecture

### Project Structure

```
seraph-seo/
├── src/
│   ├── app/                                  # Next.js App Router
│   │   ├── page.tsx                          # Dashboard: GSC summary + recent activity
│   │   ├── audit/
│   │   │   ├── page.tsx                      # Audit list (sorted lowest score first)
│   │   │   └── [postId]/page.tsx             # Per-page drill-down + AI recommendations
│   │   ├── generate/
│   │   │   └── page.tsx                      # Generate flow (topic → concept → draft → publish)
│   │   ├── refine/
│   │   │   └── page.tsx                      # Refine flow (paste → checklist → AI → diff → publish)
│   │   ├── settings/
│   │   │   └── page.tsx                      # Knowledge base editor + connector health
│   │   └── api/
│   │       ├── audit/
│   │       │   ├── route.ts                  # POST: trigger scaffold | GET: all page scores
│   │       │   └── [postId]/
│   │       │       ├── route.ts              # GET: score breakdown for one page
│   │       │       └── recommend/route.ts    # POST: AI recommendations for one page
│   │       ├── generate/
│   │       │   ├── research/route.ts         # POST: GSC check + AI concept proposal
│   │       │   └── write/route.ts            # POST: full article from approved outline
│   │       ├── refine/route.ts               # POST: AI refinement of pasted draft
│   │       ├── wordpress/
│   │       │   ├── posts/route.ts            # GET: list posts | POST: create post
│   │       │   └── posts/[id]/route.ts       # GET: single post | PUT: update post
│   │       ├── gsc/
│   │       │   ├── auth/route.ts             # GET: OAuth2 callback, store refresh token
│   │       │   └── performance/route.ts      # GET: GSC analytics for URL(s)
│   │       ├── settings/
│   │       │   ├── knowledge-base/route.ts   # GET/PUT: knowledge base record
│   │       │   └── connectors/route.ts       # GET: connector health statuses
│   │       └── usage/
│   │           └── tokens/route.ts           # GET: token usage summary
│   ├── connectors/
│   │   ├── registry.ts                       # Connector registration map
│   │   ├── wordpress/
│   │   │   ├── index.ts                      # Connector interface: connect/test/disconnect
│   │   │   └── client.ts                     # WP REST API calls (fetch posts, update post, etc.)
│   │   ├── gsc/
│   │   │   ├── index.ts                      # Connector interface
│   │   │   └── client.ts                     # GSC searchanalytics.query() wrappers
│   │   └── ai/
│   │       ├── index.ts                      # Connector interface
│   │       └── providers.ts                  # Claude + OpenAI model configs, provider selector
│   ├── lib/
│   │   ├── ai/
│   │   │   ├── guardrail.ts                  # Check daily limit → log usage → allow/block call
│   │   │   ├── context.ts                    # Assemble system prompt from knowledge base
│   │   │   └── structured.ts                 # generateObject wrappers with Zod schemas
│   │   ├── scoring/
│   │   │   ├── index.ts                      # Orchestrate 5 checks → return total 0-100
│   │   │   ├── gsc.ts                        # GSC performance score (0-20)
│   │   │   ├── meta.ts                       # Meta completeness score (0-20)
│   │   │   ├── structure.ts                  # Content structure score (0-20)
│   │   │   ├── technical.ts                  # Technical score (0-20)
│   │   │   └── linking.ts                    # Internal linking score (0-20)
│   │   └── jobs/
│   │       └── audit-scheduler.ts            # node-cron: pick up pending audit jobs every 60s
│   └── db/
│       ├── index.ts                          # Drizzle client init (better-sqlite3, file: seraph.db)
│       ├── schema.ts                         # All table definitions (Drizzle schema)
│       └── migrations/                       # Auto-generated by drizzle-kit
├── .env.local                                # Secrets — never committed
├── .env.example                              # Documented env vars template
└── package.json
```

---

### Database Schema

**`knowledge_base`**
| Field | Type | Notes |
|---|---|---|
| id | integer PK | |
| company_description | text | What De Saak does |
| tone | text | e.g. "professioneel maar toegankelijk" |
| target_audience | text | Who they serve |
| core_topics | text (JSON) | Array of topic strings |
| main_keywords | text (JSON) | Priority keyword array |
| competitors | text (JSON) | Competitor domain array |
| language | text | Default: `nl_NL` |
| updated_at | integer | Unix timestamp |

**`pages`**
| Field | Type | Notes |
|---|---|---|
| id | integer PK | |
| wp_post_id | integer | WordPress post ID |
| url | text | Full URL |
| title | text | |
| post_type | text | post / page / ACF type |
| post_status | text | publish / draft / etc |
| last_synced_at | integer | Unix timestamp |

**`gsc_cache`**
| Field | Type | Notes |
|---|---|---|
| id | integer PK | |
| page_id | integer FK → pages | |
| date_range | text | e.g. "90d" |
| clicks | integer | |
| impressions | integer | |
| ctr | real | |
| avg_position | real | |
| top_queries | text (JSON) | Array of {query, clicks, impressions} |
| cached_at | integer | Unix timestamp |

**`page_scores`**
| Field | Type | Notes |
|---|---|---|
| id | integer PK | |
| page_id | integer FK → pages | |
| total_score | integer | 0–100 |
| gsc_score | integer | 0–20 |
| meta_score | integer | 0–20 |
| structure_score | integer | 0–20 |
| technical_score | integer | 0–20 |
| linking_score | integer | 0–20 |
| scored_at | integer | Unix timestamp |

**`ai_recommendations`**
| Field | Type | Notes |
|---|---|---|
| id | integer PK | |
| page_id | integer FK → pages | |
| recommendations | text (JSON) | Array of {dimension, priority, issue, fix} |
| generated_at | integer | Unix timestamp |

**`article_drafts`**
| Field | Type | Notes |
|---|---|---|
| id | integer PK | |
| mode | text | generate / refine |
| title | text | |
| content | text | Full HTML content |
| focus_keyword | text | |
| meta_description | text | |
| seo_title | text | |
| canonical | text | |
| status | text | draft / approved / published |
| wp_post_id | integer nullable | Set after publishing |
| created_at | integer | Unix timestamp |
| updated_at | integer | Unix timestamp |

**`audit_queue`**
| Field | Type | Notes |
|---|---|---|
| id | integer PK | |
| status | text | pending / running / done / failed |
| triggered_at | integer | Unix timestamp |
| completed_at | integer nullable | Unix timestamp |
| error | text nullable | Error message if failed |

**`token_usage`**
| Field | Type | Notes |
|---|---|---|
| id | integer PK | |
| operation | text | generate / refine / audit_recommend / concept |
| tokens_used | integer | Total tokens (prompt + completion) |
| estimated_cost_eur | real | Calculated at time of call |
| provider | text | anthropic / openai |
| created_at | integer | Unix timestamp |

---

### API Design (Internal — Next.js Route Handlers)

| Method | Route | Description |
|---|---|---|
| POST | `/api/audit` | Trigger audit scaffold job → returns `{status: "queued"}` |
| GET | `/api/audit` | Get all page scores, sorted by `total_score ASC` by default |
| GET | `/api/audit/[postId]` | Get full score breakdown for one page (from DB, no AI) |
| POST | `/api/audit/[postId]/recommend` | Generate AI recommendations for one page (invokes AI) |
| POST | `/api/generate/research` | GSC lookup + AI concept proposal for a topic |
| POST | `/api/generate/write` | Write full article from an approved concept |
| POST | `/api/refine` | Run pre-AI checklist + AI refinement on pasted draft |
| GET | `/api/wordpress/posts` | Paginated list of WP posts (100/page) |
| POST | `/api/wordpress/posts` | Create new WP post with content + Yoast meta |
| GET | `/api/wordpress/posts/[id]` | Get single WP post with Yoast fields |
| PUT | `/api/wordpress/posts/[id]` | Update WP post content + Yoast meta |
| GET | `/api/gsc/auth` | OAuth2 callback — stores refresh token in `.env.local` |
| GET | `/api/gsc/performance` | Query GSC data for one URL or all URLs |
| GET | `/api/settings/knowledge-base` | Get knowledge base record |
| PUT | `/api/settings/knowledge-base` | Update knowledge base record |
| GET | `/api/settings/connectors` | Health check all registered connectors |
| GET | `/api/usage/tokens` | Token usage for today + last 30 days |

---

### Data Flow Diagrams

**Audit Scaffold:**
```
User opens /audit
  → POST /api/audit
  → Insert job into audit_queue (status: pending)
  → Return { status: "queued" }
  → Frontend polls GET /api/audit?progress every 5s

node-cron fires every 60s
  → Picks up pending job from audit_queue
  → WP connector: GET all posts + pages + ACF types
  → GSC connector: query 90d data per URL
  → scoring/index.ts: run 5 checks per page
  → Write to pages, gsc_cache, page_scores tables
  → Update audit_queue status: done

GET /api/audit returns page_scores JOIN pages ORDER BY total_score ASC
```

**Generate Flow:**
```
User enters topic on /generate
  → POST /api/generate/research
  → GSC connector: find related queries with impressions
  → AI (context.ts loads knowledge base, guardrail.ts checks token budget)
  → generateObject: { keyword, title, outline[], meta_description }
  → Return concept card to user

User approves concept
  → POST /api/generate/write
  → AI: generateText with full outline + knowledge base system prompt
  → generateObject: { content_html, focus_keyword, seo_title, meta_description, canonical }
  → Run scoring checks on output (self-verify)
  → Store in article_drafts (status: draft)
  → Return to editor view

User clicks "Publish to WordPress"
  → POST /api/wordpress/posts
  → WP connector: create post with content + Yoast meta fields
  → Update article_drafts (status: published, wp_post_id: x)
```

**Refine Flow:**
```
User pastes draft on /refine + optional keyword
  → Pre-AI checklist runs client-side: word count, heading detection, keyword presence
  → POST /api/refine
  → AI (context.ts + guardrail.ts)
  → generateObject: { content_html, focus_keyword, seo_title, meta_description, canonical }
  → Run scoring checks on output (self-verify)
  → Return before/after diff to user

User approves
  → POST /api/wordpress/posts (new) or PUT /api/wordpress/posts/[id] (existing)
  → Update article_drafts (status: published)
```

---

### Yoast SEO REST Field Reference

Fields read and written via WP REST API (`/wp-json/wp/v2/posts/[id]` `meta` object):

| Yoast Field Key | Description | Writable |
|---|---|---|
| `_yoast_wpseo_focuskw` | Focus keyword | Yes |
| `_yoast_wpseo_title` | SEO title (supports %%title%% template vars) | Yes |
| `_yoast_wpseo_metadesc` | Meta description | Yes |
| `_yoast_wpseo_canonical` | Canonical URL | Yes |
| `_yoast_wpseo_meta-robots-noindex` | Noindex flag (0 = index, 1 = noindex) | Yes |

> **Note:** Computed fields (readability score, SEO score integer) are read-only — they are recalculated by Yoast on next page view. Do not attempt to write them.
>
> **Setup required:** Yoast meta fields must be registered with `show_in_rest: true`. This requires a small snippet added to WordPress `functions.php` or a micro-plugin — provided as part of project setup documentation.

---

### GSC API Integration Details

- **Package:** `googleapis` (official Google client for Node.js)
- **Auth method:** OAuth 2.0 Authorization Code flow with `access_type: offline` to obtain a refresh token. First-time auth redirects to `/api/gsc/auth` callback which stores the refresh token in `.env.local`. Subsequent calls use the stored refresh token automatically.
- **Cannot use service account** — GSC requires OAuth with a Google account that has verified property access.
- **Key method:** `searchconsole.searchanalytics.query()` with dimensions `['query', 'page']`
- **Date range for scoring:** last 90 days
- **Date range for trend views:** up to 16 months
- **Rate limit:** 100,000 queries/day — not a concern for this use case
- **Data latency:** 2–3 days behind real-time

---

### Environment Variables

```bash
# WordPress
WP_URL=https://desaak.nl
WP_USERNAME=seraph-seo-bot
WP_APP_PASSWORD=xxxx xxxx xxxx xxxx xxxx xxxx

# Google Search Console
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
GOOGLE_REDIRECT_URI=http://localhost:3000/api/gsc/auth  # Optional after first OAuth login; only needed during authorization code exchange
GSC_SITE_URL=https://desaak.nl/
GOOGLE_REFRESH_TOKEN=                             # Populated after first OAuth login

# AI Providers
ANTHROPIC_API_KEY=sk-ant-...
OPENAI_API_KEY=sk-...
DEFAULT_AI_PROVIDER=anthropic                     # anthropic | openai

# Guardrails
DAILY_TOKEN_LIMIT=100000                          # ~€1.50/day for Claude Sonnet

# App
DB_PATH=./seraph.db
NODE_ENV=development
```

---

### Git Strategy

**Repository:** Single repo, hosted on GitHub (private). One repo covers the full Next.js project.

**Branch model:**
| Branch | Purpose |
|---|---|
| `main` | Always stable and runnable. Only merged into via PRs from feature branches. |
| `feature/[name]` | One branch per feature or mode (e.g. `feature/audit-scaffold`, `feature/refine-mode`). Branched from `main`, merged back when complete. |
| `fix/[name]` | Bug fixes branched from `main`. |

**Commit conventions (Conventional Commits):**
```
feat: add audit scoring for GSC performance dimension
fix: correct Yoast meta field write on post update
chore: update drizzle schema for token_usage table
docs: add env var documentation to .env.example
```
Types used: `feat`, `fix`, `chore`, `docs`, `refactor`

**`.gitignore` — what is never committed:**
```
.env.local          # All secrets (WP credentials, API keys, OAuth tokens)
seraph.db           # Local SQLite database (contains real site data)
seraph.db-shm
seraph.db-wal
node_modules/
.next/
```

**`.env.example` — always committed:** A fully documented template of every env var with placeholder values and comments explaining each one. Updated whenever a new env var is added.

**Milestones as GitHub releases:** Each roadmap milestone (MVP, V1, V2) is tagged as a GitHub release (e.g. `v0.1.0-mvp`) when complete, so there is a clear restore point before starting the next phase.

---

### System Design Principles

1. **Connector interface is the extension point** — `{ connect, test, disconnect, getStatus }` is the contract every integration must implement. Adding DataForSEO, Semrush, or a multi-user auth system in V1/V2 means adding a new connector folder and registering it — no changes to existing code.

2. **Scripts lead, AI augments** — Scoring, fetching, caching, and scheduling are all deterministic. AI only runs when a user action explicitly requests it. This keeps costs predictable and the tool fast.

3. **Token economics are first-class** — `guardrail.ts` runs before every AI call. Daily spend is visible on the dashboard. The guardrail blocks calls over the configured limit with a clear user-facing message.

4. **Knowledge base is the AI's DNA** — Every AI call receives the same assembled system prompt from `context.ts`: who De Saak is, their tone, audience, keywords, and language. This is never hardcoded — it comes from the editable knowledge base stored in SQLite.

5. **Self-verifying structured outputs** — AI calls that produce Yoast fields, outlines, or recommendations use `generateObject` with Zod schemas. After generation, the app runs the same scoring functions against the output and surfaces any remaining failures before the user sees the result.

6. **Modes are isolated flows** — Generate, Refine, and Audit each have their own pages, API routes, and AI operations. Adding a new mode (e.g. a Keyword Research mode in V1) means adding new files in new folders, not modifying existing flows.
