CREATE TABLE "audit_logs" (
	"id" text PRIMARY KEY NOT NULL,
	"circleId" text NOT NULL,
	"actorId" text,
	"action" varchar(80) NOT NULL,
	"entityId" text,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "caregiver_availability" (
	"id" text PRIMARY KEY NOT NULL,
	"circleId" text NOT NULL,
	"userId" text NOT NULL,
	"startsAt" timestamp with time zone NOT NULL,
	"endsAt" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "care_profiles" (
	"circleId" text PRIMARY KEY NOT NULL,
	"preferredName" text NOT NULL,
	"preferences" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"updatedAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "care_shifts" (
	"id" text PRIMARY KEY NOT NULL,
	"circleId" text NOT NULL,
	"title" text NOT NULL,
	"caregiverId" text,
	"startsAt" timestamp with time zone NOT NULL,
	"endsAt" timestamp with time zone NOT NULL,
	"timezone" text NOT NULL,
	"recurrenceId" text
);
--> statement-breakpoint
CREATE TABLE "content_reviews" (
	"id" text PRIMARY KEY NOT NULL,
	"versionId" text NOT NULL,
	"reviewerId" text NOT NULL,
	"decision" text NOT NULL,
	"reviewedAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "episode_logs" (
	"id" text PRIMARY KEY NOT NULL,
	"circleId" text NOT NULL,
	"scenarioId" text NOT NULL,
	"caregiverId" text,
	"caregiverName" text NOT NULL,
	"occurredAt" timestamp with time zone NOT NULL,
	"context" text DEFAULT '' NOT NULL,
	"strategy" text DEFAULT '' NOT NULL,
	"outcome" text NOT NULL,
	"notes" text DEFAULT '' NOT NULL,
	"followUp" text,
	"revision" integer DEFAULT 1 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "guided_answers" (
	"sessionId" text NOT NULL,
	"position" integer NOT NULL,
	"answer" text NOT NULL,
	CONSTRAINT "guided_answers_sessionId_position_pk" PRIMARY KEY("sessionId","position")
);
--> statement-breakpoint
CREATE TABLE "guided_sessions" (
	"id" text PRIMARY KEY NOT NULL,
	"circleId" text NOT NULL,
	"userId" text NOT NULL,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "handovers" (
	"id" text PRIMARY KEY NOT NULL,
	"circleId" text NOT NULL,
	"fromId" text,
	"toId" text,
	"notes" text NOT NULL,
	"acknowledgedAt" timestamp with time zone,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "notifications" (
	"id" text PRIMARY KEY NOT NULL,
	"userId" text NOT NULL,
	"circleId" text,
	"kind" text NOT NULL,
	"readAt" timestamp with time zone,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "playbook_entries" (
	"id" text PRIMARY KEY NOT NULL,
	"circleId" text NOT NULL,
	"title" text NOT NULL,
	"body" text NOT NULL,
	"category" text DEFAULT 'observation' NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"authorId" text,
	"revision" integer DEFAULT 1 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "playbook_revisions" (
	"id" text PRIMARY KEY NOT NULL,
	"entryId" text NOT NULL,
	"snapshot" jsonb NOT NULL,
	"authorId" text,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "shift_recurrence" (
	"id" text PRIMARY KEY NOT NULL,
	"circleId" text NOT NULL,
	"rule" text NOT NULL,
	"timezone" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "resources" (
	"id" text PRIMARY KEY NOT NULL,
	"organization" text NOT NULL,
	"title" text NOT NULL,
	"url" text NOT NULL,
	"revisionDate" date,
	"verifiedAt" date,
	"provenance" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "scenario_questions" (
	"scenarioId" text NOT NULL,
	"position" integer NOT NULL,
	"question" text NOT NULL,
	CONSTRAINT "scenario_questions_scenarioId_position_pk" PRIMARY KEY("scenarioId","position")
);
--> statement-breakpoint
CREATE TABLE "scenarios" (
	"id" text PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"description" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "share_links" (
	"id" text PRIMARY KEY NOT NULL,
	"circleId" text NOT NULL,
	"tokenHash" text NOT NULL,
	"expiresAt" timestamp with time zone NOT NULL,
	"revokedAt" timestamp with time zone,
	CONSTRAINT "share_links_tokenHash_unique" UNIQUE("tokenHash")
);
--> statement-breakpoint
CREATE TABLE "strategy_attempts" (
	"id" text PRIMARY KEY NOT NULL,
	"episodeId" text NOT NULL,
	"versionId" text,
	"description" text NOT NULL,
	"outcome" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "strategy_rules" (
	"id" text PRIMARY KEY NOT NULL,
	"versionId" text NOT NULL,
	"scenarioId" text NOT NULL,
	"eligibility" jsonb NOT NULL,
	"exclusions" jsonb NOT NULL
);
--> statement-breakpoint
CREATE TABLE "strategy_templates" (
	"id" text PRIMARY KEY NOT NULL,
	"description" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "strategy_versions" (
	"id" text PRIMARY KEY NOT NULL,
	"templateId" text NOT NULL,
	"version" integer NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"steps" jsonb NOT NULL,
	"rules" jsonb NOT NULL,
	"sourceIds" jsonb NOT NULL,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "shift_swap_requests" (
	"id" text PRIMARY KEY NOT NULL,
	"shiftId" text NOT NULL,
	"requesterId" text NOT NULL,
	"recipientId" text NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "user_preferences" (
	"userId" text PRIMARY KEY NOT NULL,
	"timezone" text DEFAULT 'UTC' NOT NULL,
	"preferences" jsonb DEFAULT '{}'::jsonb NOT NULL
);
--> statement-breakpoint
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_circleId_circles_id_fk" FOREIGN KEY ("circleId") REFERENCES "public"."circles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_actorId_user_id_fk" FOREIGN KEY ("actorId") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "caregiver_availability" ADD CONSTRAINT "caregiver_availability_circleId_circles_id_fk" FOREIGN KEY ("circleId") REFERENCES "public"."circles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "caregiver_availability" ADD CONSTRAINT "caregiver_availability_userId_user_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "care_profiles" ADD CONSTRAINT "care_profiles_circleId_circles_id_fk" FOREIGN KEY ("circleId") REFERENCES "public"."circles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "care_shifts" ADD CONSTRAINT "care_shifts_circleId_circles_id_fk" FOREIGN KEY ("circleId") REFERENCES "public"."circles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "care_shifts" ADD CONSTRAINT "care_shifts_caregiverId_user_id_fk" FOREIGN KEY ("caregiverId") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "care_shifts" ADD CONSTRAINT "care_shifts_recurrenceId_shift_recurrence_id_fk" FOREIGN KEY ("recurrenceId") REFERENCES "public"."shift_recurrence"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "content_reviews" ADD CONSTRAINT "content_reviews_versionId_strategy_versions_id_fk" FOREIGN KEY ("versionId") REFERENCES "public"."strategy_versions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "content_reviews" ADD CONSTRAINT "content_reviews_reviewerId_user_id_fk" FOREIGN KEY ("reviewerId") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "episode_logs" ADD CONSTRAINT "episode_logs_circleId_circles_id_fk" FOREIGN KEY ("circleId") REFERENCES "public"."circles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "episode_logs" ADD CONSTRAINT "episode_logs_scenarioId_scenarios_id_fk" FOREIGN KEY ("scenarioId") REFERENCES "public"."scenarios"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "episode_logs" ADD CONSTRAINT "episode_logs_caregiverId_user_id_fk" FOREIGN KEY ("caregiverId") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "guided_answers" ADD CONSTRAINT "guided_answers_sessionId_guided_sessions_id_fk" FOREIGN KEY ("sessionId") REFERENCES "public"."guided_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "guided_sessions" ADD CONSTRAINT "guided_sessions_circleId_circles_id_fk" FOREIGN KEY ("circleId") REFERENCES "public"."circles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "guided_sessions" ADD CONSTRAINT "guided_sessions_userId_user_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "handovers" ADD CONSTRAINT "handovers_circleId_circles_id_fk" FOREIGN KEY ("circleId") REFERENCES "public"."circles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "handovers" ADD CONSTRAINT "handovers_fromId_user_id_fk" FOREIGN KEY ("fromId") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "handovers" ADD CONSTRAINT "handovers_toId_user_id_fk" FOREIGN KEY ("toId") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_userId_user_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_circleId_circles_id_fk" FOREIGN KEY ("circleId") REFERENCES "public"."circles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "playbook_entries" ADD CONSTRAINT "playbook_entries_circleId_circles_id_fk" FOREIGN KEY ("circleId") REFERENCES "public"."circles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "playbook_entries" ADD CONSTRAINT "playbook_entries_authorId_user_id_fk" FOREIGN KEY ("authorId") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "playbook_revisions" ADD CONSTRAINT "playbook_revisions_entryId_playbook_entries_id_fk" FOREIGN KEY ("entryId") REFERENCES "public"."playbook_entries"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "playbook_revisions" ADD CONSTRAINT "playbook_revisions_authorId_user_id_fk" FOREIGN KEY ("authorId") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shift_recurrence" ADD CONSTRAINT "shift_recurrence_circleId_circles_id_fk" FOREIGN KEY ("circleId") REFERENCES "public"."circles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "scenario_questions" ADD CONSTRAINT "scenario_questions_scenarioId_scenarios_id_fk" FOREIGN KEY ("scenarioId") REFERENCES "public"."scenarios"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "share_links" ADD CONSTRAINT "share_links_circleId_circles_id_fk" FOREIGN KEY ("circleId") REFERENCES "public"."circles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "strategy_attempts" ADD CONSTRAINT "strategy_attempts_episodeId_episode_logs_id_fk" FOREIGN KEY ("episodeId") REFERENCES "public"."episode_logs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "strategy_attempts" ADD CONSTRAINT "strategy_attempts_versionId_strategy_versions_id_fk" FOREIGN KEY ("versionId") REFERENCES "public"."strategy_versions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "strategy_rules" ADD CONSTRAINT "strategy_rules_versionId_strategy_versions_id_fk" FOREIGN KEY ("versionId") REFERENCES "public"."strategy_versions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "strategy_rules" ADD CONSTRAINT "strategy_rules_scenarioId_scenarios_id_fk" FOREIGN KEY ("scenarioId") REFERENCES "public"."scenarios"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "strategy_versions" ADD CONSTRAINT "strategy_versions_templateId_strategy_templates_id_fk" FOREIGN KEY ("templateId") REFERENCES "public"."strategy_templates"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shift_swap_requests" ADD CONSTRAINT "shift_swap_requests_shiftId_care_shifts_id_fk" FOREIGN KEY ("shiftId") REFERENCES "public"."care_shifts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shift_swap_requests" ADD CONSTRAINT "shift_swap_requests_requesterId_user_id_fk" FOREIGN KEY ("requesterId") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shift_swap_requests" ADD CONSTRAINT "shift_swap_requests_recipientId_user_id_fk" FOREIGN KEY ("recipientId") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_preferences" ADD CONSTRAINT "user_preferences_userId_user_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "audit_logs_circleId_createdAt_index" ON "audit_logs" USING btree ("circleId","createdAt");--> statement-breakpoint
CREATE INDEX "care_shifts_circleId_startsAt_index" ON "care_shifts" USING btree ("circleId","startsAt");--> statement-breakpoint
CREATE INDEX "episode_logs_circleId_occurredAt_index" ON "episode_logs" USING btree ("circleId","occurredAt");--> statement-breakpoint
CREATE UNIQUE INDEX "strategy_versions_templateId_version_index" ON "strategy_versions" USING btree ("templateId","version");