CREATE TYPE "public"."category" AS ENUM('comum', 'possivel', 'rara');--> statement-breakpoint
CREATE TYPE "public"."slot" AS ENUM('comum', 'possivel', 'rara');--> statement-breakpoint
CREATE TYPE "public"."trip_status" AS ENUM('aberta', 'encerrada');--> statement-breakpoint
CREATE TABLE "creature_photo" (
	"creature_id" integer PRIMARY KEY NOT NULL,
	"mime" text NOT NULL,
	"data" "bytea" NOT NULL,
	"width" integer NOT NULL,
	"height" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "creature" (
	"id" serial PRIMARY KEY NOT NULL,
	"common_name" text NOT NULL,
	"scientific_name" text,
	"category" "category" NOT NULL,
	"tip" text,
	"active" boolean DEFAULT true NOT NULL,
	"has_photo" boolean DEFAULT false NOT NULL,
	"photo_version" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "dive_site" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "dive_site_name_unique" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "dive" (
	"id" serial PRIMARY KEY NOT NULL,
	"trip_id" integer NOT NULL,
	"number" integer NOT NULL,
	"site_id" integer NOT NULL,
	"common_creature_id" integer NOT NULL,
	"possible_creature_id" integer NOT NULL,
	"rare_creature_id" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "participant" (
	"id" serial PRIMARY KEY NOT NULL,
	"trip_id" integer NOT NULL,
	"first_name" text NOT NULL,
	"last_name" text NOT NULL,
	"name_key" text NOT NULL,
	"avatar_seed" text NOT NULL,
	"seen_intro" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sighting" (
	"participant_id" integer NOT NULL,
	"dive_id" integer NOT NULL,
	"slot" "slot" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "sighting_participant_id_dive_id_slot_pk" PRIMARY KEY("participant_id","dive_id","slot")
);
--> statement-breakpoint
CREATE TABLE "trip" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"join_code" text NOT NULL,
	"status" "trip_status" DEFAULT 'aberta' NOT NULL,
	"closed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "trip_join_code_unique" UNIQUE("join_code")
);
--> statement-breakpoint
ALTER TABLE "creature_photo" ADD CONSTRAINT "creature_photo_creature_id_creature_id_fk" FOREIGN KEY ("creature_id") REFERENCES "public"."creature"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dive" ADD CONSTRAINT "dive_trip_id_trip_id_fk" FOREIGN KEY ("trip_id") REFERENCES "public"."trip"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dive" ADD CONSTRAINT "dive_site_id_dive_site_id_fk" FOREIGN KEY ("site_id") REFERENCES "public"."dive_site"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dive" ADD CONSTRAINT "dive_common_creature_id_creature_id_fk" FOREIGN KEY ("common_creature_id") REFERENCES "public"."creature"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dive" ADD CONSTRAINT "dive_possible_creature_id_creature_id_fk" FOREIGN KEY ("possible_creature_id") REFERENCES "public"."creature"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dive" ADD CONSTRAINT "dive_rare_creature_id_creature_id_fk" FOREIGN KEY ("rare_creature_id") REFERENCES "public"."creature"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "participant" ADD CONSTRAINT "participant_trip_id_trip_id_fk" FOREIGN KEY ("trip_id") REFERENCES "public"."trip"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sighting" ADD CONSTRAINT "sighting_participant_id_participant_id_fk" FOREIGN KEY ("participant_id") REFERENCES "public"."participant"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sighting" ADD CONSTRAINT "sighting_dive_id_dive_id_fk" FOREIGN KEY ("dive_id") REFERENCES "public"."dive"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "dive_trip_number" ON "dive" USING btree ("trip_id","number");--> statement-breakpoint
CREATE UNIQUE INDEX "participant_trip_name" ON "participant" USING btree ("trip_id","name_key");