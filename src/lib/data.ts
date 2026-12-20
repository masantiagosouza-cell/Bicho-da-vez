import "server-only";
import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { creatures, dives, diveSites, participants, sightings, trips, tripSightings, type Category, type Creature, type Slot } from "@/db/schema";
import { SLOTS, SLOT_CATEGORY, computeRanking, shortName, winners } from "./game";
import { diveSlotIds } from "./dive-cards";

export async function listTrips() {
  const rows = await db
    .select({
      id: trips.id,
      name: trips.name,
      status: trips.status,
      mode: trips.mode,
      createdAt: trips.createdAt,
      dives: sql<number>`(select count(*)::int from dive d where d.trip_id = "trip"."id")`,
      participants: sql<number>`(select count(*)::int from participant p where p.trip_id = "trip"."id")`,
    })
    .from(trips)
    .orderBy(sql`${trips.status} = 'encerrada'`, desc(trips.createdAt));

  const closedIds = rows.filter((r) => r.status === "encerrada").map((r) => r.id);
  const champions = new Map<number, string[]>();
  for (const id of closedIds) {
    const r = await tripRanking(id);
    champions.set(id, winners(r).map((w) => (r.find((x) => x.participantId === w.participantId)!).displayName));
  }
  return rows.map((r) => ({ ...r, champions: champions.get(r.id) ?? [] }));
}

export async function getTrip(id: number) {
  if (!Number.isSafeInteger(id)) return null; // id inválido na URL
  const [trip] = await db.select().from(trips).where(eq(trips.id, id));
  return trip ?? null;
}

export async function getTripByCode(code: string) {
  const [trip] = await db.select().from(trips).where(eq(trips.joinCode, code.toUpperCase()));
  return trip ?? null;
}

export type DiveView = Awaited<ReturnType<typeof listDives>>[number];

/** Mergulhos da viagem, em ordem, com o ponto e as criaturas de cada carta (6; 3 nos mergulhos antigos). */
export async function listDives(tripId: number) {
  const rows = await db
    .select({
      dive: dives,
      siteName: diveSites.name,
      sightings: sql<number>`(select count(*)::int from sighting s where s.dive_id = "dive"."id")`,
    })
    .from(dives)
    .innerJoin(diveSites, eq(diveSites.id, dives.siteId))
    .where(eq(dives.tripId, tripId))
    .orderBy(asc(dives.number));
  const ids = [...new Set(rows.flatMap((r) => Object.values(diveSlotIds(r.dive))))];
  const cs = ids.length ? await db.select().from(creatures).where(inArray(creatures.id, ids)) : [];
  const byId = new Map(cs.map((c) => [c.id, c]));
  return rows.map(({ dive, siteName, sightings: marks }) => {
    const slotIds = diveSlotIds(dive);
    /** Lugares preenchidos, na ordem de exibição. */
    const slots = SLOTS.filter((s) => slotIds[s] !== undefined && byId.has(slotIds[s]!));
    return {
    id: dive.id,
    /** Com marcações, o mergulho não pode mais ser editado. */
    sightings: marks,
    number: dive.number,
    siteId: dive.siteId,
    siteName,
    slots,
    cards: Object.fromEntries(slots.map((s) => [s, byId.get(slotIds[s]!)!])) as Partial<Record<Slot, Creature>>,
  };
  });
}

export async function listSites() {
  return db.select().from(diveSites).orderBy(asc(diveSites.name));
}

export async function listCreatures() {
  return db.select().from(creatures).orderBy(asc(creatures.category), asc(creatures.commonName));
}

export async function getCreature(id: number) {
  if (!Number.isSafeInteger(id)) return null; // id inválido na URL
  const [c] = await db.select().from(creatures).where(eq(creatures.id, id));
  return c ?? null;
}

/** Em quantos mergulhos e avistamentos "viagem toda" (de qualquer viagem) a criatura aparece. */
export async function creatureUsageCount(id: number) {
  const [{ n }] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(dives)
    .where(
      sql`${id} in (${dives.commonCreatureId}, ${dives.common2CreatureId}, ${dives.common3CreatureId}, ${dives.possibleCreatureId}, ${dives.possible2CreatureId}, ${dives.rareCreatureId})`,
    );
  const [{ m }] = await db
    .select({ m: sql<number>`count(*)::int` })
    .from(tripSightings)
    .where(eq(tripSightings.creatureId, id));
  return n + m;
}

/**
 * Bichos do modo "viagem toda": os ativos do catálogo, mais algum desativado
 * que já tenha sido marcado nesta viagem (para não sumir com os pontos).
 */
export async function listTripCreatures(tripId: number) {
  const marked = db
    .select({ id: tripSightings.creatureId })
    .from(tripSightings)
    .innerJoin(participants, eq(participants.id, tripSightings.participantId))
    .where(eq(participants.tripId, tripId));
  return db
    .select()
    .from(creatures)
    .where(sql`${creatures.active} or ${creatures.id} in (${marked})`)
    .orderBy(asc(creatures.category), asc(creatures.commonName));
}

export type RankingRow = Awaited<ReturnType<typeof tripRanking>>[number];

/** Ranking da viagem: todos os participantes, inclusive quem está zerado. */
export async function tripRanking(tripId: number) {
  const ps = await db.select().from(participants).where(eq(participants.tripId, tripId));
  const ss = ps.length
    ? await db
        .select({ participantId: sightings.participantId, slot: sightings.slot })
        .from(sightings)
        .innerJoin(dives, eq(dives.id, sightings.diveId))
        .where(eq(dives.tripId, tripId))
    : [];
  // Avistamentos do modo "viagem toda": a categoria vem do bicho.
  const ts = ps.length
    ? await db
        .select({ participantId: tripSightings.participantId, category: creatures.category })
        .from(tripSightings)
        .innerJoin(creatures, eq(creatures.id, tripSightings.creatureId))
        .innerJoin(participants, eq(participants.id, tripSightings.participantId))
        .where(eq(participants.tripId, tripId))
    : [];
  const byParticipant = new Map<number, { category: Category }[]>();
  const add = (participantId: number, category: Category) => {
    if (!byParticipant.has(participantId)) byParticipant.set(participantId, []);
    byParticipant.get(participantId)!.push({ category });
  };
  for (const s of ss) add(s.participantId, SLOT_CATEGORY[s.slot]);
  for (const s of ts) add(s.participantId, s.category);
  const ranking = computeRanking(ps.map((p) => ({ participantId: p.id, sightings: byParticipant.get(p.id) ?? [] })));
  const byId = new Map(ps.map((p) => [p.id, p]));
  return ranking.map((r) => {
    const p = byId.get(r.participantId)!;
    return {
      ...r,
      firstName: p.firstName,
      lastName: p.lastName,
      avatarSeed: p.avatarSeed,
      displayName: shortName(p.firstName, p.lastName),
    };
  });
}

/** Quantas marcações o mergulho já tem (de qualquer participante). */
export async function diveSightingCount(diveId: number) {
  const [{ n }] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(sightings)
    .where(eq(sightings.diveId, diveId));
  return n;
}

export async function getDive(tripId: number, diveId: number) {
  if (!Number.isSafeInteger(tripId) || !Number.isSafeInteger(diveId)) return null;
  const [d] = await db.select().from(dives).where(and(eq(dives.id, diveId), eq(dives.tripId, tripId)));
  return d ?? null;
}
