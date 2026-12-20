"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { participants, type Slot } from "@/db/schema";
import { cleanName, gamePath, nameKey } from "@/lib/game";
import { avatarSeed } from "@/lib/avatar";
import { getTripByCode } from "@/lib/data";
import {
  PARTICIPANT_COOKIE_OPTIONS,
  getSession,
  newSessionToken,
  participantCookie,
} from "@/lib/participant";
import { setSighting, setTripSighting } from "@/lib/sightings";

export type JoinState = { error?: string; field?: "firstName" | "lastName" } | undefined;

const MAX_NAME = 30;

export async function joinTrip(code: string, _prev: JoinState, fd: FormData): Promise<JoinState> {
  const trip = await getTripByCode(code);
  if (!trip) return { error: "Viagem não encontrada. Leia o QR code de novo." };

  const firstName = cleanName(String(fd.get("firstName") ?? ""));
  const lastName = cleanName(String(fd.get("lastName") ?? ""));
  const variant = Math.max(0, Math.min(9999, Number(fd.get("avatarVariant")) || 0));
  if (!firstName) return { error: "Digite seu nome.", field: "firstName" };
  if (!lastName) return { error: "Digite seu sobrenome.", field: "lastName" };
  if (firstName.length > MAX_NAME || lastName.length > MAX_NAME) {
    return { error: `Use no máximo ${MAX_NAME} letras em cada campo.` };
  }

  const key = nameKey(firstName, lastName);
  const findExisting = async () =>
    (await db.select().from(participants).where(and(eq(participants.tripId, trip.id), eq(participants.nameKey, key))))[0];

  // Mesmo nome e sobrenome na viagem = mesma pessoa (troca de celular).
  let p = await findExisting();
  if (!p) {
    try {
      [p] = await db
        .insert(participants)
        .values({
          tripId: trip.id,
          firstName,
          lastName,
          nameKey: key,
          avatarSeed: avatarSeed(firstName, lastName, variant),
          sessionToken: newSessionToken(),
        })
        .returning();
    } catch {
      p = await findExisting(); // duas entradas ao mesmo tempo com o mesmo nome
      if (!p) return { error: "Não foi possível entrar. Tente de novo." };
    }
  }

  (await cookies()).set(participantCookie(trip.id), p.sessionToken, PARTICIPANT_COOKIE_OPTIONS);
  revalidatePath(`/master/viagens/${trip.id}`);
  if (trip.status === "encerrada") redirect(`/v/${trip.joinCode}/ranking`);
  redirect(p.seenIntro ? gamePath(trip) : `/v/${trip.joinCode}/como-funciona`);
}

export async function finishIntro(code: string) {
  const { trip, participant } = await getSession(code);
  if (!trip) redirect("/");
  if (!participant) redirect(`/v/${code}`);
  await db.update(participants).set({ seenIntro: true }).where(eq(participants.id, participant.id));
  redirect(gamePath(trip));
}

export async function toggleSighting(
  code: string,
  diveId: number,
  slot: Slot,
  seen: boolean,
): Promise<{ error?: string }> {
  const { trip, participant } = await getSession(code);
  if (!trip || !participant) return { error: "Sua sessão expirou. Entre de novo com seu nome." };
  const res = await setSighting(participant.id, diveId, slot, seen);
  revalidatePath(`/v/${trip.joinCode}`, "layout");
  return "error" in res ? { error: res.error } : {};
}

/** Modo "viagem toda": marca ou desmarca um bicho. */
export async function toggleCreature(code: string, creatureId: number, seen: boolean): Promise<{ error?: string }> {
  const { trip, participant } = await getSession(code);
  if (!trip || !participant) return { error: "Sua sessão expirou. Entre de novo com seu nome." };
  const res = await setTripSighting(participant.id, creatureId, seen);
  revalidatePath(`/v/${trip.joinCode}`, "layout");
  return "error" in res ? { error: res.error } : {};
}

export async function changeAvatar(code: string) {
  const { trip, participant } = await getSession(code);
  if (!trip || !participant) return;
  const variant = 1 + (crypto.getRandomValues(new Uint32Array(1))[0] % 9999);
  await db
    .update(participants)
    .set({ avatarSeed: avatarSeed(participant.firstName, participant.lastName, variant) })
    .where(eq(participants.id, participant.id));
  revalidatePath(`/v/${trip.joinCode}`, "layout");
}

export async function leaveDevice(code: string) {
  const { trip } = await getSession(code);
  if (trip) (await cookies()).delete(participantCookie(trip.id));
  redirect(`/v/${code}`);
}
