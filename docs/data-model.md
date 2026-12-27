# Data model

The Drizzle schema in lib/db.ts defines circle-scoped records and foreign keys. Migrations live in drizzle. Authentication tables belong to Better Auth. Private episodes and playbook entries have revision records. Care shifts reference members and optional recurrence records. Invitation and summary tokens are stored as hashes.

Run pnpm db:generate after schema changes and pnpm db:migrate to apply migrations. The seed command adds scenario and resource references and draft strategy versions.
