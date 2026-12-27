ALTER TABLE "audit_logs" DROP CONSTRAINT "audit_logs_actorId_user_id_fk";
--> statement-breakpoint
ALTER TABLE "care_shifts" DROP CONSTRAINT "care_shifts_caregiverId_user_id_fk";
--> statement-breakpoint
ALTER TABLE "content_reviews" DROP CONSTRAINT "content_reviews_reviewerId_user_id_fk";
--> statement-breakpoint
ALTER TABLE "episode_logs" DROP CONSTRAINT "episode_logs_caregiverId_user_id_fk";
--> statement-breakpoint
ALTER TABLE "episode_revisions" DROP CONSTRAINT "episode_revisions_authorId_user_id_fk";
--> statement-breakpoint
ALTER TABLE "guided_sessions" DROP CONSTRAINT "guided_sessions_userId_user_id_fk";
--> statement-breakpoint
ALTER TABLE "handovers" DROP CONSTRAINT "handovers_fromId_user_id_fk";
--> statement-breakpoint
ALTER TABLE "handovers" DROP CONSTRAINT "handovers_toId_user_id_fk";
--> statement-breakpoint
ALTER TABLE "playbook_entries" DROP CONSTRAINT "playbook_entries_authorId_user_id_fk";
--> statement-breakpoint
ALTER TABLE "playbook_revisions" DROP CONSTRAINT "playbook_revisions_authorId_user_id_fk";
--> statement-breakpoint
ALTER TABLE "shift_swap_requests" DROP CONSTRAINT "shift_swap_requests_requesterId_user_id_fk";
--> statement-breakpoint
ALTER TABLE "shift_swap_requests" DROP CONSTRAINT "shift_swap_requests_recipientId_user_id_fk";
--> statement-breakpoint
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_actorId_user_id_fk" FOREIGN KEY ("actorId") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "care_shifts" ADD CONSTRAINT "care_shifts_caregiverId_user_id_fk" FOREIGN KEY ("caregiverId") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "content_reviews" ADD CONSTRAINT "content_reviews_reviewerId_user_id_fk" FOREIGN KEY ("reviewerId") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "episode_logs" ADD CONSTRAINT "episode_logs_caregiverId_user_id_fk" FOREIGN KEY ("caregiverId") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "episode_revisions" ADD CONSTRAINT "episode_revisions_authorId_user_id_fk" FOREIGN KEY ("authorId") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "guided_sessions" ADD CONSTRAINT "guided_sessions_userId_user_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "handovers" ADD CONSTRAINT "handovers_fromId_user_id_fk" FOREIGN KEY ("fromId") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "handovers" ADD CONSTRAINT "handovers_toId_user_id_fk" FOREIGN KEY ("toId") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "playbook_entries" ADD CONSTRAINT "playbook_entries_authorId_user_id_fk" FOREIGN KEY ("authorId") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "playbook_revisions" ADD CONSTRAINT "playbook_revisions_authorId_user_id_fk" FOREIGN KEY ("authorId") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shift_swap_requests" ADD CONSTRAINT "shift_swap_requests_requesterId_user_id_fk" FOREIGN KEY ("requesterId") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shift_swap_requests" ADD CONSTRAINT "shift_swap_requests_recipientId_user_id_fk" FOREIGN KEY ("recipientId") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;