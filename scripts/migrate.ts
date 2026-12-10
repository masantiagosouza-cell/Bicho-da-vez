/**
 * Roda as migrações do banco e, se o catálogo estiver vazio, carrega as
 * criaturas iniciais. Executado automaticamente antes de cada build.
 */
import "dotenv/config";
import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import { sql as dsql } from "drizzle-orm";
import { creatures } from "../src/db/schema";
import { initialCatalog } from "../src/lib/initial-catalog";

async function main() {
  // Migrações preferem a conexão direta (sem pooler), se o Neon fornecer.
  const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
  if (!url) {
    console.log("[migrate] DATABASE_URL ausente: pulando migrações.");
    return;
  }
  const client = postgres(url, { prepare: false, max: 1, onnotice: () => {} });
  const db = drizzle(client);
  await migrate(db, { migrationsFolder: "drizzle" });
  console.log("[migrate] migrações aplicadas.");

  const [{ count }] = await db
    .select({ count: dsql<number>`count(*)::int` })
    .from(creatures);
  if (count === 0) {
    await db.insert(creatures).values(initialCatalog);
    console.log(`[migrate] catálogo inicial carregado (${initialCatalog.length} criaturas).`);
  }
  await client.end();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
