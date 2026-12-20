import "server-only";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { dives, participants, sightings, trips, type Slot } from "@/db/schema";
import { SLOTS } from "./game";
import { diveSlotIds } from "./dive-cards";

/**
 * Marca ou desmarca um avistamento. Usado pelo participante e pelo master
 * (para quem não tem celular). Só vale com a viagem aberta.
 */
export async function setSighting(
  participantId: number,
  diveId: number,
  slot: Slot,
  seen: boolean,
): Promise<{ error: string } | { ok: true }> {
  if (!SLOTS.includes(slot)) return { error: "Carta inválida." };
  const [row] = await db
    .select({ status: trips.status, dive: dives })
    .from(dives)
    .innerJoin(trips, eq(trips.id, dives.tripId))
    .innerJoin(participants, and(eq(participants.tripId, trips.id), eq(participants.id, participantId)))
    .where(eq(dives.id, diveId));
  if (!row) return { error: "Mergulho não encontrado." };
  if (diveSlotIds(row.dive)[slot] === undefined) return { error: "Carta inválida." };
  if (row.status === "encerrada") return { error: "A viagem foi encerrada. Os registros estão travados." };

  if (seen) {
    await db.insert(sightings).values({ participantId, diveId, slot }).onConflictDoNothing();
  } else {
    await db
      .delete(sightings)
      .where(and(eq(sightings.participantId, participantId), eq(sightings.diveId, diveId), eq(sightings.slot, slot)));
  }
  return { ok: true };
}

/** Marcações de um participante, como "diveId:slot". */
export async function participantMarks(participantId: number): Promise<string[]> {
  const rows = await db
    .select({ diveId: sightings.diveId, slot: sightings.slot })
    .from(sightings)
    .where(eq(sightings.participantId, participantId));
  return rows.map((r) => `${r.diveId}:${r.slot}`);
}
