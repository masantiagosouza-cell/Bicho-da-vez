import "server-only";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { creatures, dives, diveSites, participants, sightings, trips, type Category, type Slot } from "@/db/schema";
import { CARDS_PER_CATEGORY, CATEGORIES, SLOTS, SLOT_CATEGORY, makeJoinCode, nameKey } from "./game";
import { diveSlotColumns } from "./dive-cards";
import { avatarSeed } from "./avatar";
import { newSessionToken } from "./participant";

/**
 * Viagem de demonstração para testar em produção: 3 mergulhos e 9
 * participantes fictícios. Os pontos foram pensados para testar o desempate:
 *  - Rafael e Júlia: 16 pts, Rafael na frente por ter mais raros;
 *  - Lucas e Lara: 6 pts e 1 raro cada, empate total (mesma posição).
 */
const SITES = ["Lagoa Azul", "Saco do Céu", "Ilha da Josefa"];

// [nome, sobrenome, marcações como "<mergulho><carta>": c, c2, c3 comuns; p, p2 possíveis; r rara]
const PEOPLE: [string, string, string[]][] = [
  ["Marina", "Santos", ["1r", "2r", "3r", "1p", "2p", "1c", "1c2", "2p2", "3c3"]], // 18 pts, 3 raros
  ["Rafael", "Lima", ["1r", "2r", "1p", "2p", "3p", "1p2", "3c2", "1c3"]], // 16 pts, 2 raros
  ["Júlia", "Prado", ["1r", "1p", "2p", "3p", "1c", "2c", "3c", "2p2", "2c3", "3c3"]], // 16 pts, 1 raro
  ["Pedro", "Alves", ["2r", "1p", "3p", "1c", "2c", "3c", "3p2", "1c2"]], // 13 pts, 1 raro
  ["Camila", "Rocha", ["1p", "2p", "3p", "1c", "1c2", "1c3"]], // 9 pts
  ["Thiago", "Mendes", ["1p", "2p", "1c", "2c", "2c2"]], // 7 pts
  ["Lucas", "Ferreira", ["3r", "1c", "2c", "3c2"]], // 6 pts, 1 raro
  ["Lara", "Gomes", ["2r", "1c", "3c", "2c2"]], // 6 pts, 1 raro (empate com Lucas)
  ["Beatriz", "Nunes", ["1p", "2c", "3c"]], // 4 pts
];

const MARK: Record<string, Slot> = { c: "comum", c2: "comum2", c3: "comum3", p: "possivel", p2: "possivel2", r: "rara" };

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
  if (CATEGORIES.some((c) => byCat[c].length < CARDS_PER_CATEGORY[c])) {
    throw new Error("O catálogo precisa de ao menos 3 comuns, 2 possíveis e 1 raro ativos.");
  }

  const diveIds: number[] = [];
  for (let i = 0; i < SITES.length; i++) {
    const existing = await db.select().from(diveSites).where(eq(diveSites.name, SITES[i]));
    const siteId = existing[0]?.id ?? (await db.insert(diveSites).values({ name: SITES[i] }).returning())[0].id;
    // k-ésima carta da categoria no mergulho i: bichos diferentes dentro do mesmo mergulho.
    const pick = (slot: Slot) => {
      const cat = SLOT_CATEGORY[slot];
      const k = SLOTS.filter((s) => SLOT_CATEGORY[s] === cat).indexOf(slot);
      return byCat[cat][(i * CARDS_PER_CATEGORY[cat] + k) % byCat[cat].length].id;
    };
    const [d] = await db
      .insert(dives)
      .values({
        tripId: trip.id,
        number: i + 1,
        siteId,
        ...diveSlotColumns(Object.fromEntries(SLOTS.map((s) => [s, pick(s)])) as Record<Slot, number>),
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
      marks.map((m) => ({ participantId: p.id, diveId: diveIds[Number(m[0]) - 1], slot: MARK[m.slice(1)] })),
    );
  }
  return trip.id;
}
