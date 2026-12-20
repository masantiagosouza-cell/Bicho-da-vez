CREATE TYPE "public"."trip_mode" AS ENUM('viagem', 'mergulho');--> statement-breakpoint
CREATE TABLE "trip_sighting" (
	"participant_id" integer NOT NULL,
	"creature_id" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "trip_sighting_participant_id_creature_id_pk" PRIMARY KEY("participant_id","creature_id")
);
--> statement-breakpoint
ALTER TABLE "trip" ADD COLUMN "mode" "trip_mode" DEFAULT 'viagem' NOT NULL;--> statement-breakpoint
ALTER TABLE "trip_sighting" ADD CONSTRAINT "trip_sighting_participant_id_participant_id_fk" FOREIGN KEY ("participant_id") REFERENCES "public"."participant"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trip_sighting" ADD CONSTRAINT "trip_sighting_creature_id_creature_id_fk" FOREIGN KEY ("creature_id") REFERENCES "public"."creature"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
-- Viagens que já têm mergulhos continuam no modo por mergulho; as vazias passam a "viagem toda".
UPDATE "trip" SET "mode" = 'mergulho' WHERE EXISTS (SELECT 1 FROM "dive" WHERE "dive"."trip_id" = "trip"."id");
