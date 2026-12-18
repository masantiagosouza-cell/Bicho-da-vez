import "server-only";
import { desc, eq, isNull, gt, and } from "drizzle-orm";
import { db } from "@/db";
import { activity, staffSessions } from "@/db/schema";
import type { Staff } from "./auth";

/** Grava uma ação do staff. O texto completa a frase "Fulano …" (ex.: "criou o Mergulho 3"). */
export async function logActivity(staff: Pick<Staff, "name">, text: string, trip?: { id: number | null; name: string } | null) {
  await db.insert(activity).values({ staffName: staff.name, text, tripId: trip?.id ?? null, tripName: trip?.name ?? null });
}

export async function listActivity(opts: { tripId?: number; limit?: number } = {}) {
  return db
    .select()
    .from(activity)
    .where(opts.tripId ? eq(activity.tripId, opts.tripId) : undefined)
    .orderBy(desc(activity.at), desc(activity.id))
    .limit(opts.limit ?? 200);
}

/** Quem está conectado: sessões abertas usadas nos últimos 30 dias. */
export async function listStaffSessions() {
  return db
    .select()
    .from(staffSessions)
    .where(and(isNull(staffSessions.endedAt), gt(staffSessions.lastSeenAt, new Date(Date.now() - 30 * 24 * 3600_000))))
    .orderBy(desc(staffSessions.lastSeenAt));
}
