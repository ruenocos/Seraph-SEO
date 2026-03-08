# Project Status

## Current Phase: MVP Complete

All MVP milestone items are implemented. The app is ready for credential wiring and first-run testing.

---

## MVP Progress

### Infrastructure
- [x] Next.js 15 project scaffolded (`create-next-app`)
- [x] Drizzle ORM + better-sqlite3 configured
- [x] Database schema created and migrations generated
- [x] `.env.local` + `.env.example` set up
- [x] node-cron scheduler initialized

### Connectors
- [x] WordPress connector — Application Passwords auth, REST API v2
- [x] GSC connector — OAuth2 flow, `searchanalytics.query()`
- [x] AI connector — Vercel AI SDK, Claude + OpenAI providers
- [x] Connector registry + health check endpoint

### Knowledge Base
- [x] Settings page (`/settings`)
- [x] Knowledge base form (editable company profile)
- [x] `context.ts` — system prompt assembly
- [x] `guardrail.ts` — daily token budget enforcement

### Audit Mode
- [x] Audit scaffold job (WP fetch + GSC fetch + scoring)
- [x] `scoring/` — all 5 dimensions implemented
- [x] Audit list view (`/audit`) — sortable table, score chips
- [x] Audit drill-down (`/audit/[postId]`) — score breakdown
- [x] AI recommendations on demand

### Generate Mode
- [x] Research step — GSC lookup + AI concept proposal
- [x] Write step — full article generation
- [x] Split-pane editor view
- [x] Publish to WordPress

### Refine Mode
- [x] Pre-AI checklist (word count, headings, keyword)
- [x] AI refinement + Yoast field generation
- [x] Before/after diff view
- [x] Publish to WordPress (new or update)

### Dashboard
- [x] Overview page (`/`) — GSC summary + token usage
- [x] Token usage widget (today + 30-day trend)

---

## V1 Planned (not started)
- Keyword strategy module
- Content calendar
- Competitor research

## V2 Planned (not started)
- Automated internal linking
- Image suggestions
- Onboarding conversation
- Multi-language
- Multi-user

---

## What's Next

MVP is live and connectors are wired up. Next up is **V1 — Keyword Strategy Module** (first of three V1 features).

---

## Blockers / Open Questions

| Item | Status |
|---|---|
| WordPress Application Password created for De Saak | Done |
| Google Search Console OAuth app created in GCP | Done |
| Yoast `show_in_rest` snippet added to WP `functions.php` | Unconfirmed — needs verification |
| Anthropic API key provisioned | Done |
