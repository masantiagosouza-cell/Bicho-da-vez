CREATE TYPE "public"."creature_group" AS ENUM('peixe', 'raia', 'molusco', 'crustaceo', 'tartaruga', 'outro');--> statement-breakpoint
ALTER TABLE "creature" ADD COLUMN "group" "creature_group" DEFAULT 'peixe' NOT NULL;--> statement-breakpoint
-- Classifica o catálogo atual pelo nome; o resto fica como peixe (dá para trocar no Catálogo).
UPDATE "creature" SET "group" = CASE
  WHEN "common_name" ILIKE 'raia%' OR "common_name" ILIKE 'cação%' OR "common_name" ILIKE 'tubarão%' THEN 'raia'
  WHEN "common_name" ILIKE 'polvo%' OR "common_name" ILIKE 'lula%' OR "common_name" ILIKE 'nudibr%' THEN 'molusco'
  WHEN "common_name" ILIKE 'caranguejo%' OR "common_name" ILIKE 'lagosta%' OR "common_name" ILIKE 'camarão%' THEN 'crustaceo'
  WHEN "common_name" ILIKE 'tartaruga%' THEN 'tartaruga'
  WHEN "common_name" ILIKE 'verme%' OR "common_name" ILIKE 'pepino%' OR "common_name" ILIKE 'estrela%' OR "common_name" ILIKE 'ouriço%' THEN 'outro'
  ELSE 'peixe'
END::"creature_group";
