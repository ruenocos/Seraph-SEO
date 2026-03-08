Review all project documentation and bring it in sync with the current state of the codebase. Do the following checks in order:

1. **Folder layout** — Glob `src/**/*` and compare the real structure against the Folder Layout section in `CLAUDE.md`. Add any new files or folders that are missing. Remove any that no longer exist.

2. **API routes** — Glob `src/app/api/**/route.ts` and compare against the API Design table in `docs/project_spec.md`. Add any new routes. Mark removed routes as removed.

3. **Database schema** — Read `src/db/schema.ts` and compare table definitions against the Database Schema section in `docs/project_spec.md`. Update any fields or tables that have changed.

4. **Environment variables** — Read `.env.example` and compare against the Environment Variables section in `docs/project_spec.md`. Add any new vars. Remove any that no longer exist.

5. **Connectors** — Glob `src/connectors/*/index.ts` and compare against the Connectors table in `docs/architecture.md`. Add any new connectors.

6. **project_status.md** — Read `docs/project_status.md`. For each unchecked MVP item, check whether the corresponding file or route exists in the codebase. If it exists and appears complete, mark it as done `[x]`. Update the Current Phase heading if all items in a section are complete.

7. **CLAUDE.md constraints** — Skim for any documented constraints that contradict what you see in the actual code. Flag them but do not silently change them — report them to the user for confirmation.

After completing all checks, report:
- What was updated and where
- Any contradictions found that need human review
- Any docs that were already in sync (so the user knows what was checked)
