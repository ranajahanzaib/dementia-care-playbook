# Architecture

Next.js App Router serves the React workspace and route handlers. Tailwind and local CSS provide the responsive theme. shadcn/ui dialogs provide focus management. TanStack Query manages private workspace requests and Recharts presents scenario counts with a table alternative.

Better Auth uses Drizzle and PostgreSQL. The schema and migrations cover profiles, membership, invitations, observations, revisions, scheduling, handovers, content, notifications, sharing and audit events. API handlers check the session and circle membership before accessing records.

Scheduling uses PostgreSQL transaction locks to serialize claims and check overlaps. Weekly recurrences retain local time across daylight saving changes. The strategy engine selects published versions using deterministic rules. Draft content is reserved for the fictional demo.
