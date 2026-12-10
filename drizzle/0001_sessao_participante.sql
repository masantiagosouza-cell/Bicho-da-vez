ALTER TABLE "participant" ADD COLUMN "session_token" text NOT NULL;--> statement-breakpoint
ALTER TABLE "participant" ADD CONSTRAINT "participant_session_token_unique" UNIQUE("session_token");