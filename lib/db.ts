import { drizzle } from "drizzle-orm/node-postgres";
import { boolean, jsonb, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { Pool } from "pg";
export const user = pgTable("user", {
  id: text().primaryKey(),
  name: text().notNull(),
  email: text().notNull().unique(),
  emailVerified: boolean().notNull(),
  image: text(),
  createdAt: timestamp().notNull(),
  updatedAt: timestamp().notNull(),
});
export const session = pgTable("session", {
  id: text().primaryKey(),
  token: text().notNull().unique(),
  userId: text()
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  expiresAt: timestamp().notNull(),
  createdAt: timestamp().notNull(),
  updatedAt: timestamp().notNull(),
  ipAddress: text(),
  userAgent: text(),
});
export const account = pgTable("account", {
  id: text().primaryKey(),
  accountId: text().notNull(),
  providerId: text().notNull(),
  userId: text()
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  accessToken: text(),
  refreshToken: text(),
  idToken: text(),
  accessTokenExpiresAt: timestamp(),
  refreshTokenExpiresAt: timestamp(),
  scope: text(),
  password: text(),
  createdAt: timestamp().notNull(),
  updatedAt: timestamp().notNull(),
});
export const verification = pgTable("verification", {
  id: text().primaryKey(),
  identifier: text().notNull(),
  value: text().notNull(),
  expiresAt: timestamp().notNull(),
  createdAt: timestamp(),
  updatedAt: timestamp(),
});
export const circles = pgTable("circles", {
  id: text().primaryKey(),
  name: text().notNull(),
  ownerId: text()
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  data: jsonb().notNull(),
});
export const members = pgTable("members", {
  id: text().primaryKey(),
  circleId: text()
    .notNull()
    .references(() => circles.id, { onDelete: "cascade" }),
  userId: text()
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  role: text().notNull(),
});
export const pool = new Pool({ connectionString: process.env.DATABASE_URL });
export const db = drizzle(pool);
export const invitations = pgTable("invitations", {
  id: text().primaryKey(),
  circleId: text()
    .notNull()
    .references(() => circles.id, { onDelete: "cascade" }),
  email: text().notNull(),
  role: text().notNull(),
  tokenHash: text().notNull().unique(),
  expiresAt: timestamp().notNull(),
  acceptedAt: timestamp(),
  revoked: boolean().notNull().default(false),
});

// Care records use circle-scoped keys throughout.
import {
  date,
  index,
  integer,
  primaryKey,
  uniqueIndex,
  varchar,
} from "drizzle-orm/pg-core";
export const userPreferences = pgTable("user_preferences", {
  userId: text()
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  timezone: text().notNull().default("UTC"),
  preferences: jsonb().notNull().default({}),
});
export const careProfiles = pgTable("care_profiles", {
  circleId: text()
    .primaryKey()
    .references(() => circles.id, { onDelete: "cascade" }),
  preferredName: text().notNull(),
  preferences: jsonb().notNull().default({}),
  updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});
export const scenariosTable = pgTable("scenarios", {
  id: text().primaryKey(),
  title: text().notNull(),
  description: text().notNull(),
});
export const scenarioQuestions = pgTable(
  "scenario_questions",
  {
    scenarioId: text()
      .notNull()
      .references(() => scenariosTable.id),
    position: integer().notNull(),
    question: text().notNull(),
  },
  (t) => [primaryKey({ columns: [t.scenarioId, t.position] })],
);
export const resourcesTable = pgTable("resources", {
  id: text().primaryKey(),
  organization: text().notNull(),
  title: text().notNull(),
  url: text().notNull(),
  revisionDate: date(),
  verifiedAt: date(),
  provenance: text().notNull(),
});
export const strategyTemplates = pgTable("strategy_templates", {
  id: text().primaryKey(),
  description: text().notNull(),
});
export const strategyVersions = pgTable(
  "strategy_versions",
  {
    id: text().primaryKey(),
    templateId: text()
      .notNull()
      .references(() => strategyTemplates.id),
    version: integer().notNull(),
    status: text().notNull().default("draft"),
    steps: jsonb().notNull(),
    rules: jsonb().notNull(),
    sourceIds: jsonb().notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex().on(t.templateId, t.version)],
);
export const strategyRules = pgTable("strategy_rules", {
  id: text().primaryKey(),
  versionId: text()
    .notNull()
    .references(() => strategyVersions.id, { onDelete: "cascade" }),
  scenarioId: text()
    .notNull()
    .references(() => scenariosTable.id),
  eligibility: jsonb().notNull(),
  exclusions: jsonb().notNull(),
});
export const contentReviews = pgTable("content_reviews", {
  id: text().primaryKey(),
  versionId: text()
    .notNull()
    .references(() => strategyVersions.id),
  reviewerId: text()
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  decision: text().notNull(),
  reviewedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});
export const guidedSessions = pgTable("guided_sessions", {
  id: text().primaryKey(),
  circleId: text()
    .notNull()
    .references(() => circles.id, { onDelete: "cascade" }),
  userId: text()
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});
export const guidedAnswers = pgTable(
  "guided_answers",
  {
    sessionId: text()
      .notNull()
      .references(() => guidedSessions.id, { onDelete: "cascade" }),
    position: integer().notNull(),
    answer: text().notNull(),
  },
  (t) => [primaryKey({ columns: [t.sessionId, t.position] })],
);
export const episodeLogs = pgTable(
  "episode_logs",
  {
    id: text().primaryKey(),
    circleId: text()
      .notNull()
      .references(() => circles.id, { onDelete: "cascade" }),
    scenarioId: text()
      .notNull()
      .references(() => scenariosTable.id),
    caregiverId: text().references(() => user.id, { onDelete: "set null" }),
    caregiverName: text().notNull(),
    occurredAt: timestamp({ withTimezone: true }).notNull(),
    context: text().notNull().default(""),
    strategy: text().notNull().default(""),
    outcome: text().notNull(),
    notes: text().notNull().default(""),
    followUp: text(),
    revision: integer().notNull().default(1),
  },
  (t) => [index().on(t.circleId, t.occurredAt)],
);
export const strategyAttempts = pgTable("strategy_attempts", {
  id: text().primaryKey(),
  episodeId: text()
    .notNull()
    .references(() => episodeLogs.id, { onDelete: "cascade" }),
  versionId: text().references(() => strategyVersions.id),
  description: text().notNull(),
  outcome: text().notNull(),
});
export const playbookEntries = pgTable("playbook_entries", {
  id: text().primaryKey(),
  circleId: text()
    .notNull()
    .references(() => circles.id, { onDelete: "cascade" }),
  title: text().notNull(),
  body: text().notNull(),
  category: text().notNull().default("observation"),
  status: text().notNull().default("active"),
  authorId: text().references(() => user.id, { onDelete: "set null" }),
  revision: integer().notNull().default(1),
});
export const playbookRevisions = pgTable("playbook_revisions", {
  id: text().primaryKey(),
  entryId: text()
    .notNull()
    .references(() => playbookEntries.id, { onDelete: "cascade" }),
  snapshot: jsonb().notNull(),
  authorId: text().references(() => user.id, { onDelete: "set null" }),
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});
export const availability = pgTable("caregiver_availability", {
  id: text().primaryKey(),
  circleId: text()
    .notNull()
    .references(() => circles.id, { onDelete: "cascade" }),
  userId: text()
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  startsAt: timestamp({ withTimezone: true }).notNull(),
  endsAt: timestamp({ withTimezone: true }).notNull(),
});
export const recurrence = pgTable("shift_recurrence", {
  id: text().primaryKey(),
  circleId: text()
    .notNull()
    .references(() => circles.id, { onDelete: "cascade" }),
  rule: text().notNull(),
  timezone: text().notNull(),
});
export const careShifts = pgTable(
  "care_shifts",
  {
    id: text().primaryKey(),
    circleId: text()
      .notNull()
      .references(() => circles.id, { onDelete: "cascade" }),
    title: text().notNull(),
    confirmation: text().notNull().default("confirmed"),
    caregiverId: text().references(() => user.id, { onDelete: "set null" }),
    startsAt: timestamp({ withTimezone: true }).notNull(),
    endsAt: timestamp({ withTimezone: true }).notNull(),
    timezone: text().notNull(),
    recurrenceId: text().references(() => recurrence.id),
  },
  (t) => [index().on(t.circleId, t.startsAt)],
);
export const swapRequests = pgTable("shift_swap_requests", {
  id: text().primaryKey(),
  shiftId: text()
    .notNull()
    .references(() => careShifts.id, { onDelete: "cascade" }),
  requesterId: text()
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  recipientId: text()
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  status: text().notNull().default("pending"),
});
export const handovers = pgTable("handovers", {
  id: text().primaryKey(),
  circleId: text()
    .notNull()
    .references(() => circles.id, { onDelete: "cascade" }),
  fromId: text().references(() => user.id, { onDelete: "set null" }),
  toId: text().references(() => user.id, { onDelete: "set null" }),
  notes: text().notNull(),
  acknowledgedAt: timestamp({ withTimezone: true }),
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});
export const notifications = pgTable("notifications", {
  id: text().primaryKey(),
  userId: text()
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  circleId: text().references(() => circles.id, { onDelete: "cascade" }),
  kind: text().notNull(),
  readAt: timestamp({ withTimezone: true }),
  emailSentAt: timestamp({ withTimezone: true }),
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});
export const shareLinks = pgTable("share_links", {
  id: text().primaryKey(),
  circleId: text()
    .notNull()
    .references(() => circles.id, { onDelete: "cascade" }),
  tokenHash: text().notNull().unique(),
  expiresAt: timestamp({ withTimezone: true }).notNull(),
  revokedAt: timestamp({ withTimezone: true }),
  snapshot: jsonb().notNull().default({}),
  createdBy: text().references(() => user.id, { onDelete: "set null" }),
});
export const auditLogs = pgTable(
  "audit_logs",
  {
    id: text().primaryKey(),
    circleId: text()
      .notNull()
      .references(() => circles.id, { onDelete: "cascade" }),
    actorId: text().references(() => user.id, { onDelete: "set null" }),
    action: varchar({ length: 80 }).notNull(),
    entityId: text(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index().on(t.circleId, t.createdAt)],
);
export const episodeRevisions = pgTable("episode_revisions", {
  id: text().primaryKey(),
  episodeId: text()
    .notNull()
    .references(() => episodeLogs.id, { onDelete: "cascade" }),
  snapshot: jsonb().notNull(),
  authorId: text().references(() => user.id, { onDelete: "set null" }),
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});
export const circlePolicies = pgTable("circle_policies", {
  circleId: text()
    .primaryKey()
    .references(() => circles.id, { onDelete: "cascade" }),
  retentionDays: integer(),
  updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});
export const rateLimits = pgTable("rate_limits", {
  key: text().primaryKey(),
  windowStart: timestamp({ withTimezone: true }).notNull(),
  count: integer().notNull(),
});
export const playbookSuggestions = pgTable("playbook_suggestions", {
  id: text().primaryKey(),
  circleId: text()
    .notNull()
    .references(() => circles.id, { onDelete: "cascade" }),
  entryId: text()
    .notNull()
    .references(() => playbookEntries.id, { onDelete: "cascade" }),
  authorId: text().references(() => user.id, { onDelete: "set null" }),
  title: text().notNull(),
  body: text().notNull(),
  category: text().notNull(),
  status: text().notNull().default("pending"),
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});
