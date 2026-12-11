"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { parseCrop } from "@/lib/crop";
import { and, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { creaturePhotos, creatures, dives, diveSites, participants, trips, type Category } from "@/db/schema";
import { requireMaster } from "@/lib/auth";
import { MASTER_COOKIE, masterToken } from "@/lib/master-token";
import { CATEGORIES, CATEGORY_LABEL, CATEGORY_NOUN, cleanName, makeJoinCode, nameKey } from "@/lib/game";
import { avatarSeed } from "@/lib/avatar";
import { newSessionToken } from "@/lib/participant";
import { setSighting } from "@/lib/sightings";
import { createDemoTrip } from "@/lib/demo";
import { creatureUsageCount, diveSightingCount, getTrip } from "@/lib/data";

export type FormState = { error?: string; ok?: boolean } | undefined;

// ---------- Acesso ----------

export async function login(_prev: FormState, fd: FormData): Promise<FormState> {
  const password = String(fd.get("password") ?? "");
  if (!process.env.MASTER_PASSWORD) return { error: "A senha do master não foi configurada no servidor." };
  if (password !== process.env.MASTER_PASSWORD) return { error: "Senha incorreta." };
  const store = await cookies();
  store.set(MASTER_COOKIE, (await masterToken())!, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 180,
  });
  redirect("/master");
}

export async function logout() {
  (await cookies()).delete(MASTER_COOKIE);
  redirect("/master/login");
}

// ---------- Viagens ----------

export async function createTrip(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireMaster();
  const name = cleanName(String(fd.get("name") ?? ""));
  if (!name) return { error: "Dê um nome para a viagem." };
  if (name.length > 60) return { error: "Nome muito longo (máximo 60 caracteres)." };

  let id: number | undefined;
  for (let attempt = 0; attempt < 5 && !id; attempt++) {
    try {
      const [row] = await db.insert(trips).values({ name, joinCode: makeJoinCode() }).returning({ id: trips.id });
      id = row.id;
    } catch (e) {
      if (attempt === 4) throw e; // colisão de código repetida: improvável
    }
  }
  revalidatePath("/master");
  redirect(`/master/viagens/${id}`);
}

export async function setTripStatus(tripId: number, status: "aberta" | "encerrada") {
  await requireMaster();
  await db
    .update(trips)
    .set({ status, closedAt: status === "encerrada" ? new Date() : null })
    .where(eq(trips.id, tripId));
  revalidatePath("/", "layout");
}

// ---------- Mergulhos ----------

export type SaveDiveInput = {
  tripId: number;
  diveId?: number;
  siteId?: number;
  newSiteName?: string;
  cards: Record<Category, number | null>;
};

export type SaveDiveResult =
  | { error: string }
  | { ok: true; diveId: number };

export async function saveDive(input: SaveDiveInput): Promise<SaveDiveResult> {
  await requireMaster();
  const trip = await getTrip(input.tripId);
  if (!trip) return { error: "Viagem não encontrada." };
  if (trip.status === "encerrada") return { error: "A viagem está encerrada. Reabra para editar." };

  // Ponto de mergulho
  let siteId = input.siteId;
  const newSite = cleanName(input.newSiteName ?? "");
  if (newSite) {
    const [existing] = await db.select().from(diveSites).where(sql`lower(${diveSites.name}) = lower(${newSite})`);
    siteId = existing
      ? existing.id
      : (await db.insert(diveSites).values({ name: newSite }).returning({ id: diveSites.id }))[0].id;
  }
  if (!siteId) return { error: "Escolha o ponto de mergulho." };

  // Cartas
  for (const cat of CATEGORIES) {
    if (!input.cards[cat]) return { error: `Falta escolher a carta ${CATEGORY_NOUN[cat]}.` };
  }
  const ids = CATEGORIES.map((c) => input.cards[c]!);
  const found = await db.select().from(creatures).where(inArray(creatures.id, ids));
  const byId = new Map(found.map((c) => [c.id, c]));

  const existing = input.diveId
    ? (await db.select().from(dives).where(and(eq(dives.id, input.diveId), eq(dives.tripId, trip.id))))[0]
    : undefined;
  if (input.diveId && !existing) return { error: "Mergulho não encontrado." };
  const previous: Record<Category, number | undefined> = {
    comum: existing?.commonCreatureId,
    possivel: existing?.possibleCreatureId,
    rara: existing?.rareCreatureId,
  };

  for (const cat of CATEGORIES) {
    const c = byId.get(input.cards[cat]!);
    if (!c) return { error: "Uma das cartas não existe mais no catálogo." };
    // A carta já salva no mergulho continua válida mesmo se mudou de categoria depois.
    if (c.category !== cat && previous[cat] !== c.id) {
      return { error: `${c.commonName} não é da categoria ${CATEGORY_LABEL[cat]}.` };
    }
  }

  if (existing) {
    // Regra: o mergulho só é editável enquanto ninguém marcou nada nele.
    if ((await diveSightingCount(existing.id)) > 0) {
      return { error: "Alguém já marcou este mergulho. Ele não pode mais ser editado." };
    }
    await db
      .update(dives)
      .set({
        siteId,
        commonCreatureId: input.cards.comum!,
        possibleCreatureId: input.cards.possivel!,
        rareCreatureId: input.cards.rara!,
      })
      .where(eq(dives.id, existing.id));
    revalidatePath("/", "layout");
    return { ok: true, diveId: existing.id };
  }

  // Novo mergulho: próximo número da viagem. O índice único protege contra corrida.
  for (let attempt = 0; attempt < 3; attempt++) {
    const [{ next }] = await db
      .select({ next: sql<number>`coalesce(max(${dives.number}), 0)::int + 1` })
      .from(dives)
      .where(eq(dives.tripId, trip.id));
    try {
      const [row] = await db
        .insert(dives)
        .values({
          tripId: trip.id,
          number: next,
          siteId,
          commonCreatureId: input.cards.comum!,
          possibleCreatureId: input.cards.possivel!,
          rareCreatureId: input.cards.rara!,
        })
        .returning({ id: dives.id });
      revalidatePath("/", "layout");
      return { ok: true, diveId: row.id };
    } catch (e) {
      if (attempt === 2) throw e;
    }
  }
  return { error: "Não foi possível salvar. Tente de novo." };
}

/**
 * Exclui um mergulho criado por engano. Só vale enquanto ninguém marcou nada
 * nele; os mergulhos seguintes são renumerados (3 vira 2, 4 vira 3...).
 */
export async function deleteDive(tripId: number, diveId: number): Promise<{ error: string } | undefined> {
  await requireMaster();
  const trip = await getTrip(tripId);
  if (!trip) return { error: "Viagem não encontrada." };
  if (trip.status === "encerrada") return { error: "A viagem está encerrada. Reabra para editar." };
  const [dive] = await db.select().from(dives).where(and(eq(dives.id, diveId), eq(dives.tripId, trip.id)));
  if (!dive) return { error: "Mergulho não encontrado." };
  if ((await diveSightingCount(dive.id)) > 0) {
    return { error: "Alguém já marcou este mergulho. Ele não pode mais ser excluído." };
  }
  await db.transaction(async (tx) => {
    await tx.delete(dives).where(eq(dives.id, dive.id));
    // Em dois passos, para não esbarrar no índice único (viagem, número).
    const later = and(eq(dives.tripId, trip.id), sql`${dives.number} > ${dive.number}`);
    await tx.update(dives).set({ number: sql`-${dives.number}` }).where(later);
    await tx
      .update(dives)
      .set({ number: sql`-${dives.number} - 1` })
      .where(and(eq(dives.tripId, trip.id), sql`${dives.number} < 0`));
  });
  revalidatePath("/", "layout");
  redirect(`/master/viagens/${trip.id}`);
}

// ---------- Catálogo ----------

const MAX_PHOTO_BYTES = 3 * 1024 * 1024;

export async function saveCreature(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireMaster();
  const id = Number(fd.get("id")) || undefined;
  const commonName = cleanName(String(fd.get("commonName") ?? ""));
  const scientificName = cleanName(String(fd.get("scientificName") ?? "")) || null;
  const tip = cleanName(String(fd.get("tip") ?? "")) || null;
  const category = String(fd.get("category") ?? "") as Category;
  const active = fd.getAll("active").includes("true");
  const photo = fd.get("photo");
  const removePhoto = fd.get("removePhoto") === "true";

  if (!commonName) return { error: "Informe o nome comum." };
  if (!CATEGORIES.includes(category)) return { error: "Escolha a categoria." };
  if (tip && tip.length > 220) return { error: "O texto “Sobre o bicho” deve ter no máximo 220 caracteres." };

  let photoData: { data: Buffer; mime: string; width: number; height: number } | null = null;
  if (photo instanceof File && photo.size > 0) {
    if (!["image/jpeg", "image/png"].includes(photo.type)) return { error: "A foto deve ser JPEG ou PNG." };
    if (photo.size > MAX_PHOTO_BYTES) return { error: "Foto muito grande." };
    photoData = {
      data: Buffer.from(await photo.arrayBuffer()),
      mime: photo.type,
      width: Number(fd.get("photoWidth")) || 0,
      height: Number(fd.get("photoHeight")) || 0,
    };
  }

  const crop = parseCrop(fd.get("cropX"), fd.get("cropY"), fd.get("cropZoom"));
  const values = { commonName, scientificName, tip, category, active, cropX: crop.x, cropY: crop.y, cropZoom: crop.zoom };
  const creatureId = id
    ? (await db.update(creatures).set(values).where(eq(creatures.id, id)).returning({ id: creatures.id }))[0]?.id
    : (await db.insert(creatures).values(values).returning({ id: creatures.id }))[0].id;
  if (!creatureId) return { error: "Criatura não encontrada." };

  if (photoData) {
    await db
      .insert(creaturePhotos)
      .values({ creatureId, ...photoData })
      .onConflictDoUpdate({ target: creaturePhotos.creatureId, set: photoData });
    await db
      .update(creatures)
      .set({ hasPhoto: true, photoVersion: sql`${creatures.photoVersion} + 1` })
      .where(eq(creatures.id, creatureId));
  } else if (removePhoto) {
    await db.delete(creaturePhotos).where(eq(creaturePhotos.creatureId, creatureId));
    await db.update(creatures).set({ hasPhoto: false }).where(eq(creatures.id, creatureId));
  }

  revalidatePath("/", "layout");
  redirect("/master/catalogo");
}

export async function deleteCreature(id: number): Promise<FormState> {
  await requireMaster();
  if ((await creatureUsageCount(id)) > 0) {
    return { error: "Esta criatura já foi usada em mergulhos e não pode ser excluída. Desative-a." };
  }
  await db.delete(creatures).where(eq(creatures.id, id));
  revalidatePath("/", "layout");
  redirect("/master/catalogo");
}

// ---------- Participantes ----------

async function openTripOf(participantId: number) {
  const [row] = await db
    .select({ participant: participants, status: trips.status })
    .from(participants)
    .innerJoin(trips, eq(trips.id, participants.tripId))
    .where(eq(participants.id, participantId));
  return row ?? null;
}

function readNames(fd: FormData) {
  const firstName = cleanName(String(fd.get("firstName") ?? ""));
  const lastName = cleanName(String(fd.get("lastName") ?? ""));
  if (!firstName || !lastName) return { error: "Preencha nome e sobrenome." } as const;
  if (firstName.length > 30 || lastName.length > 30) return { error: "Use no máximo 30 letras em cada campo." } as const;
  return { firstName, lastName, key: nameKey(firstName, lastName) } as const;
}

/** Para quem não tem celular: o master cadastra e marca por ele. */
export async function addParticipant(tripId: number, _prev: FormState, fd: FormData): Promise<FormState> {
  await requireMaster();
  const trip = await getTrip(tripId);
  if (!trip) return { error: "Viagem não encontrada." };
  if (trip.status === "encerrada") return { error: "A viagem está encerrada. Reabra para editar." };
  const names = readNames(fd);
  if ("error" in names) return { error: names.error };
  const [dup] = await db
    .select({ id: participants.id })
    .from(participants)
    .where(and(eq(participants.tripId, trip.id), eq(participants.nameKey, names.key)));
  if (dup) return { error: "Essa pessoa já está na viagem." };
  const [p] = await db
    .insert(participants)
    .values({
      tripId: trip.id,
      firstName: names.firstName,
      lastName: names.lastName,
      nameKey: names.key,
      avatarSeed: avatarSeed(names.firstName, names.lastName),
      sessionToken: newSessionToken(),
    })
    .returning({ id: participants.id });
  revalidatePath("/", "layout");
  redirect(`/master/viagens/${trip.id}/participantes/${p.id}`);
}

export async function renameParticipant(participantId: number, _prev: FormState, fd: FormData): Promise<FormState> {
  await requireMaster();
  const row = await openTripOf(participantId);
  if (!row) return { error: "Participante não encontrado." };
  if (row.status === "encerrada") return { error: "A viagem está encerrada. Reabra para editar." };
  const names = readNames(fd);
  if ("error" in names) return { error: names.error };
  const [dup] = await db
    .select({ id: participants.id })
    .from(participants)
    .where(and(eq(participants.tripId, row.participant.tripId), eq(participants.nameKey, names.key)));
  if (dup && dup.id !== participantId) return { error: "Já existe alguém com esse nome nesta viagem." };
  await db
    .update(participants)
    .set({ firstName: names.firstName, lastName: names.lastName, nameKey: names.key })
    .where(eq(participants.id, participantId));
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function removeParticipant(participantId: number): Promise<FormState> {
  await requireMaster();
  const row = await openTripOf(participantId);
  if (!row) return { error: "Participante não encontrado." };
  if (row.status === "encerrada") return { error: "A viagem está encerrada. Reabra para editar." };
  await db.delete(participants).where(eq(participants.id, participantId));
  revalidatePath("/", "layout");
  redirect(`/master/viagens/${row.participant.tripId}/participantes`);
}

export async function masterToggleSighting(
  participantId: number,
  diveId: number,
  slot: Category,
  seen: boolean,
): Promise<{ error?: string }> {
  await requireMaster();
  const res = await setSighting(participantId, diveId, slot, seen);
  revalidatePath("/", "layout");
  return "error" in res ? { error: res.error } : {};
}

// ---------- Demonstração e exclusão de viagem ----------

export async function createDemo() {
  await requireMaster();
  const id = await createDemoTrip();
  revalidatePath("/", "layout");
  redirect(`/master/viagens/${id}`);
}

/** Apaga a viagem com mergulhos, participantes e avistamentos. Útil para testes. */
export async function deleteTrip(tripId: number) {
  await requireMaster();
  await db.delete(trips).where(eq(trips.id, tripId));
  revalidatePath("/", "layout");
  redirect("/master");
}
