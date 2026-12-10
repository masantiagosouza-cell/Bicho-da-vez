import "server-only";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { creatures, dives, diveSites, participants, sightings, trips, type Category } from "@/db/schema";
import { CATEGORIES, makeJoinCode, nameKey } from "./game";
import { avatarSeed } from "./avatar";
import { newSessionToken } from "./participant";

/**
 * Viagem de demonstração para testar em produção: 3 mergulhos e 9
 * participantes fictícios. Os pontos foram pensados para testar o desempate:
 *  - Rafael e Júlia: 12 pts, Rafael na frente por ter mais raros;
 *  - Lucas e Lara: 5 pts e 1 raro cada, empate total (mesma posição).
 */
const SITES = ["Lagoa Azul", "Saco do Céu", "Ilha da Josefa"];

// [nome, sobrenome, marcações como "mergulho:categoria"]
const PEOPLE: [string, string, string[]][] = [
  ["Marina", "Santos", ["1r", "2r", "3r", "1p", "2p", "1c"]], // 14 pts, 3 raros
  ["Rafael", "Lima", ["1r", "2r", "1p", "2p", "3p"]], // 12 pts, 2 raros
  ["Júlia", "Prado", ["1r", "1p", "2p", "3p", "1c", "2c", "3c"]], // 12 pts, 1 raro
  ["Pedro", "Alves", ["2r", "1p", "3p", "1c", "2c", "3c"]], // 10 pts, 1 raro
  ["Camila", "Rocha", ["1p", "2p", "3p", "1c"]], // 7 pts
  ["Thiago", "Mendes", ["1p", "2p", "1c", "2c"]], // 6 pts
  ["Lucas", "Ferreira", ["3r", "1c", "2c"]], // 5 pts, 1 raro
  ["Lara", "Gomes", ["2r", "1c", "3c"]], // 5 pts, 1 raro (empate com Lucas)
  ["Beatriz", "Nunes", ["1p", "2c", "3c"]], // 4 pts
];

const LETTER: Record<string, Category> = { c: "comum", p: "possivel", r: "rara" };

export async function createDemoTrip(): Promise<number> {
  const today = new Date().toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
  const [trip] = await db
    .insert(trips)
    .values({ name: `Demonstração · ${today}`, joinCode: makeJoinCode() })
    .returning();

  const active = await db.select().from(creatures).where(eq(creatures.active, true)).orderBy(asc(creatures.id));
  const byCat = Object.fromEntries(CATEGORIES.map((c) => [c, active.filter((x) => x.category === c)])) as Record<
    Category,
    typeof active
  >;
  if (CATEGORIES.some((c) => byCat[c].length === 0)) throw new Error("O catálogo precisa de uma criatura ativa por categoria.");

  const diveIds: number[] = [];
  for (let i = 0; i < SITES.length; i++) {
    const existing = await db.select().from(diveSites).where(eq(diveSites.name, SITES[i]));
    const siteId = existing[0]?.id ?? (await db.insert(diveSites).values({ name: SITES[i] }).returning())[0].id;
    const pick = (c: Category) => byCat[c][i % byCat[c].length].id;
    const [d] = await db
      .insert(dives)
      .values({
        tripId: trip.id,
        number: i + 1,
        siteId,
        commonCreatureId: pick("comum"),
        possibleCreatureId: pick("possivel"),
        rareCreatureId: pick("rara"),
      })
      .returning({ id: dives.id });
    diveIds.push(d.id);
  }

  for (const [first, last, marks] of PEOPLE) {
    const [p] = await db
      .insert(participants)
      .values({
        tripId: trip.id,
        firstName: first,
        lastName: last,
        nameKey: nameKey(first, last),
        avatarSeed: avatarSeed(first, last),
        sessionToken: newSessionToken(),
        seenIntro: true,
      })
      .returning({ id: participants.id });
    await db.insert(sightings).values(
      marks.map((m) => ({ participantId: p.id, diveId: diveIds[Number(m[0]) - 1], slot: LETTER[m[1]] })),
    );
  }
  return trip.id;
}
