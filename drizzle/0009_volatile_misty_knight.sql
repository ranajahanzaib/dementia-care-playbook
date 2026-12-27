CREATE TABLE "playbook_suggestions" (
	"id" text PRIMARY KEY NOT NULL,
	"circleId" text NOT NULL,
	"entryId" text NOT NULL,
	"authorId" text,
	"title" text NOT NULL,
	"body" text NOT NULL,
	"category" text NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "playbook_suggestions" ADD CONSTRAINT "playbook_suggestions_circleId_circles_id_fk" FOREIGN KEY ("circleId") REFERENCES "public"."circles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "playbook_suggestions" ADD CONSTRAINT "playbook_suggestions_entryId_playbook_entries_id_fk" FOREIGN KEY ("entryId") REFERENCES "public"."playbook_entries"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "playbook_suggestions" ADD CONSTRAINT "playbook_suggestions_authorId_user_id_fk" FOREIGN KEY ("authorId") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;