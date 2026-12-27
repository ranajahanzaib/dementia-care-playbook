CREATE TABLE "episode_revisions" (
	"id" text PRIMARY KEY NOT NULL,
	"episodeId" text NOT NULL,
	"snapshot" jsonb NOT NULL,
	"authorId" text,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "episode_revisions" ADD CONSTRAINT "episode_revisions_episodeId_episode_logs_id_fk" FOREIGN KEY ("episodeId") REFERENCES "public"."episode_logs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "episode_revisions" ADD CONSTRAINT "episode_revisions_authorId_user_id_fk" FOREIGN KEY ("authorId") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;