ALTER TYPE "public"."slot" ADD VALUE 'comum2';--> statement-breakpoint
ALTER TYPE "public"."slot" ADD VALUE 'comum3';--> statement-breakpoint
ALTER TYPE "public"."slot" ADD VALUE 'possivel2';--> statement-breakpoint
ALTER TABLE "dive" ADD COLUMN "common2_creature_id" integer;--> statement-breakpoint
ALTER TABLE "dive" ADD COLUMN "common3_creature_id" integer;--> statement-breakpoint
ALTER TABLE "dive" ADD COLUMN "possible2_creature_id" integer;--> statement-breakpoint
ALTER TABLE "dive" ADD CONSTRAINT "dive_common2_creature_id_creature_id_fk" FOREIGN KEY ("common2_creature_id") REFERENCES "public"."creature"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dive" ADD CONSTRAINT "dive_common3_creature_id_creature_id_fk" FOREIGN KEY ("common3_creature_id") REFERENCES "public"."creature"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dive" ADD CONSTRAINT "dive_possible2_creature_id_creature_id_fk" FOREIGN KEY ("possible2_creature_id") REFERENCES "public"."creature"("id") ON DELETE no action ON UPDATE no action;