CREATE TABLE "invitations" (
	"id" text PRIMARY KEY NOT NULL,
	"circleId" text NOT NULL,
	"email" text NOT NULL,
	"role" text NOT NULL,
	"tokenHash" text NOT NULL,
	"expiresAt" timestamp NOT NULL,
	"acceptedAt" timestamp,
	"revoked" boolean DEFAULT false NOT NULL,
	CONSTRAINT "invitations_tokenHash_unique" UNIQUE("tokenHash")
);
--> statement-breakpoint
ALTER TABLE "invitations" ADD CONSTRAINT "invitations_circleId_circles_id_fk" FOREIGN KEY ("circleId") REFERENCES "public"."circles"("id") ON DELETE cascade ON UPDATE no action;