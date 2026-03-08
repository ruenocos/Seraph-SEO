End-of-session wrap-up. Sync all documentation, update CLAUDE.md, update the changelog, then commit and push everything modified this session. Execute the following steps in order.

---

## Step 1 — Sync docs/

### 1a. Folder layout
Glob `src/**/*` and compare the real structure against the Folder Layout section in `CLAUDE.md`. Add any new files or folders that are missing. Remove any that no longer exist.

### 1b. API routes
Glob `src/app/api/**/route.ts` and compare against the API Design table in `docs/project_spec.md`. Add any new routes. Mark removed routes as removed.

### 1c. Database schema
Read `src/db/schema.ts` and compare table definitions against the Database Schema section in `docs/project_spec.md`. Update any fields or tables that have changed.

### 1d. Environment variables
Read `.env.example` and compare against the Environment Variables section in `docs/project_spec.md`. Add any new vars. Remove any that no longer exist.

### 1e. Connectors
Glob `src/connectors/*/index.ts` and compare against the Connectors table in `docs/architecture.md`. Add any new connectors.

### 1f. project_status.md
Read `docs/project_status.md`. For each unchecked MVP item, check whether the corresponding file or route exists in the codebase. If it exists and appears complete, mark it as done `[x]`. Update the Current Phase heading if all items in a section are complete.

---

## Step 2 — Update CLAUDE.md

Read `CLAUDE.md` and update it for any of the following changes detected in Step 1. Only update sections where something actually changed.

| If you found… | Update this section in CLAUDE.md |
|---|---|
| New or removed files/folders | **Folder Layout** |
| New or changed connectors | **Architecture Overview** + **Folder Layout** |
| New environment variables | Repository Etiquette — `.env.example must stay updated` note |
| New shared components | **Folder Layout** (components/ subsection) |
| New subagents in `.claude/agents/` | **Subagents** table |
| New slash commands in `.claude/commands/` | **Skills & Slash Commands** table |
| Changes to testing or build procedures | **Testing & Verifying** section |
| New constraints enforced in code | **Constraints and Policies** — flag for user confirmation before writing |
| Known issues or workarounds (TODO/HACK comments) | **Constraints and Policies** or a new **Known Issues** section |

Do not silently change constraints. If a CLAUDE.md constraint contradicts the actual code, report it and ask for confirmation before editing.

---

## Step 3 — Update changelog

Run the `changelog-updater` subagent. It will read recent git history and any uncommitted changes, then write a properly formatted entry to `docs/changelog.md` and tick off completed items in `docs/project_status.md`.

---

## Step 4 — Commit and push everything

1. Run `git status` to see all modified and untracked files.
2. Run `git diff --stat` to confirm what changed.
3. Stage all modified files — code, docs, CLAUDE.md, changelog — everything the session touched:
   ```
   git add -A
   ```
   Then verify the staged list does not include any of these (unstage if present):
   - `.env.local`
   - `seraph.db`, `seraph.db-shm`, `seraph.db-wal`
   - `node_modules/`, `.next/`
4. Write a conventional commit message describing the session's work. If the session produced a single logical change, use one commit type (`feat:`, `fix:`, etc.). If it mixed concerns, use `chore:` and list what was done in the body. Always end the body with the doc/changelog update note.
5. Commit using the HEREDOC format.
6. Push to the current branch: `git push`

---

## Step 5 — Report

- **Docs updated:** list each file and what changed
- **CLAUDE.md updated:** list each section and what changed (or "no changes needed")
- **Changelog:** summarise the entry added
- **Committed:** commit hash and message
- **Pushed to:** branch name
- **Needs human review:** any flagged contradictions or constraint conflicts
