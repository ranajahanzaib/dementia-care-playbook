# Testing

Run pnpm test for deterministic matching, scheduling and permission tests. Run pnpm lint, pnpm typecheck and pnpm build for static checks and the production build.

Database integration tests require a disposable PostgreSQL database, migrations, seed data and a running server. Set DATABASE_URL and TEST_ORIGIN before pnpm test:integration. Playwright runs desktop and mobile safety flow checks with pnpm e2e after a build. Install its browsers with pnpm exec playwright install.

Run `python3 scripts/check-secrets.py --working-tree` to check tracked and untracked source files for common credential formats. The check reports locations without displaying values. It complements dependency auditing and manual review. Run `pnpm audit` to check dependencies against the current advisory database.
