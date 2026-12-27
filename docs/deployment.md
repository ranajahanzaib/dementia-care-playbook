# Deployment

Provision PostgreSQL with restricted credentials and encrypted backups. Configure DATABASE_URL, BETTER_AUTH_URL with the public HTTPS origin, BETTER_AUTH_SECRET with a unique random value, SMTP_URL and EMAIL_FROM. Configure CONTENT_REVIEWER_IDS only for qualified reviewers. Configure JOB_SECRET with a separate random value.

Run pnpm db:migrate, pnpm db:seed, pnpm build and pnpm start behind HTTPS. The health endpoint is /api/health. Schedule a POST to /api/jobs with an Authorization header containing Bearer followed by JOB_SECRET. The job creates reminders and applies configured retention policies. Protect the job secret and monitor delivery failures.

Configure your deployment proxy to redact share tokens and authentication URLs from request logs. Review database backup, retention and access procedures before handling real care records.
