import "server-only";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { participants } from "@/db/schema";
import { getTripByCode } from "./data";

/** Um cookie por viagem: dá para estar em duas viagens no mesmo celular. */
export const participantCookie = (tripId: number) => `bicho_v${tripId}`;

export const PARTICIPANT_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: 60 * 60 * 24 * 90,
};

export function newSessionToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  return Buffer.from(bytes).toString("base64url");
}

/** Viagem pelo código + participante deste celular (ou null). */
export async function getSession(code: string) {
  const trip = await getTripByCode(code);
  if (!trip) return { trip: null, participant: null };
  const token = (await cookies()).get(participantCookie(trip.id))?.value;
  if (!token) return { trip, participant: null };
  const [participant] = await db
    .select()
    .from(participants)
    .where(and(eq(participants.sessionToken, token), eq(participants.tripId, trip.id)));
  return { trip, participant: participant ?? null };
}

/** Para as telas do jogo: sem sessão, volta para a entrada. */
export async function requireParticipant(code: string) {
  const { trip, participant } = await getSession(code);
  if (!trip) notFound();
  if (!participant) redirect(`/v/${trip.joinCode}`);
  return { trip, participant };
}
