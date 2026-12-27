CREATE TABLE "circle_policies" (
	"circleId" text PRIMARY KEY NOT NULL,
	"retentionDays" integer,
	"updatedAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "notifications" ADD COLUMN "emailSentAt" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "circle_policies" ADD CONSTRAINT "circle_policies_circleId_circles_id_fk" FOREIGN KEY ("circleId") REFERENCES "public"."circles"("id") ON DELETE cascade ON UPDATE no action;