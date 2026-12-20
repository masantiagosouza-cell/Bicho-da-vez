import "server-only";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { creatures, participants, trips, tripSightings, type Category } from "@/db/schema";
import { CATEGORIES, makeJoinCode, nameKey } from "./game";
import { avatarSeed } from "./avatar";
import { newSessionToken } from "./participant";

/**
 * Viagem de demonstração para testar em produção, no modo "viagem toda", com
 * 9 participantes fictícios. Os pontos foram pensados para testar o desempate:
 *  - Rafael e Júlia: 14 pts, Rafael na frente por ter mais raros;
 *  - Lucas e Lara: 5 pts e 1 raro cada, empate total (mesma posição).
 */

/** Quantos bichos de cada categoria a demonstração usa (c1..c3, p1..p4, r1..r3). */
const NEEDED: Record<Category, number> = { comum: 3, possivel: 4, rara: 3 };

// [nome, sobrenome, bichos vistos: "c2" = 2º comum do catálogo, "p4" = 4º possível, "r1" = 1º raro]
const PEOPLE: [string, string, string[]][] = [
  ["Marina", "Santos", ["r1", "r2", "r3", "p1", "p2", "c1", "c2"]], // 15 pts, 3 raros
  ["Rafael", "Lima", ["r1", "r2", "p1", "p2", "p3", "c1", "c2"]], // 14 pts, 2 raros
  ["Júlia", "Prado", ["r1", "p1", "p2", "p3", "p4", "c1", "c2", "c3"]], // 14 pts, 1 raro
  ["Pedro", "Alves", ["r2", "p1", "p3", "c1", "c2", "c3"]], // 10 pts, 1 raro
  ["Camila", "Rocha", ["p1", "p2", "p3", "c1"]], // 7 pts
  ["Thiago", "Mendes", ["p1", "p2", "c1", "c2"]], // 6 pts
  ["Lucas", "Ferreira", ["r3", "c1", "c2"]], // 5 pts, 1 raro
  ["Lara", "Gomes", ["r2", "c1", "c3"]], // 5 pts, 1 raro (empate com Lucas)
  ["Beatriz", "Nunes", ["p1", "c2", "c3"]], // 4 pts
];

const LETTER: Record<string, Category> = { c: "comum", p: "possivel", r: "rara" };

export async function createDemoTrip(): Promise<number> {
  const active = await db.select().from(creatures).where(eq(creatures.active, true)).orderBy(asc(creatures.id));
  const byCat = Object.fromEntries(CATEGORIES.map((c) => [c, active.filter((x) => x.category === c)])) as Record<
    Category,
    typeof active
  >;
  if (CATEGORIES.some((c) => byCat[c].length < NEEDED[c])) {
    throw new Error("O catálogo precisa de ao menos 3 comuns, 4 possíveis e 3 raros ativos.");
  }

  const today = new Date().toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
  const [trip] = await db
    .insert(trips)
    .values({ name: `Demonstração · ${today}`, mode: "viagem", joinCode: makeJoinCode() })
    .returning();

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
    await db.insert(tripSightings).values(
      marks.map((m) => ({ participantId: p.id, creatureId: byCat[LETTER[m[0]]][Number(m.slice(1)) - 1].id })),
    );
  }
  return trip.id;
}
