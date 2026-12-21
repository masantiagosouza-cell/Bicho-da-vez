"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { and, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { creaturePhotos, creatures, dives, diveSites, participants, staffSessions, trips, type Category, type CreatureGroup, type Slot, type TripMode } from "@/db/schema";
import { STAFF_COOKIE, STAFF_NAME_COOKIE, deviceLabel, requireMaster } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import { MASTER_COOKIE, masterToken } from "@/lib/master-token";
import { CATEGORIES, CATEGORY_LABEL, GROUPS, SLOTS, SLOT_CATEGORY, cleanName, makeJoinCode, nameKey, shortName } from "@/lib/game";
import { diveSlotColumns, diveSlotIds } from "@/lib/dive-cards";
import { avatarSeed } from "@/lib/avatar";
import { newSessionToken } from "@/lib/participant";
import { setSighting, setTripSighting } from "@/lib/sightings";
import { createDemoTrip } from "@/lib/demo";
import { creatureUsageCount, diveSightingCount, getTrip } from "@/lib/data";

export type FormState = { error?: string; ok?: boolean } | undefined;

// ---------- Acesso ----------

export type LoginState = { error?: string; field?: "name" | "password" } | undefined;

const COOKIE_BASE = { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/" } as const;
const HALF_YEAR = 60 * 60 * 24 * 180;

export async function login(_prev: LoginState, fd: FormData): Promise<LoginState> {
  const name = cleanName(String(fd.get("name") ?? ""));
  const password = String(fd.get("password") ?? "");
  if (!name) return { error: "Digite seu nome.", field: "name" };
  if (name.length > 40) return { error: "Use no máximo 40 letras.", field: "name" };
  if (!process.env.MASTER_PASSWORD) return { error: "A senha do staff não foi configurada no servidor.", field: "password" };
  if (password !== process.env.MASTER_PASSWORD) return { error: "Senha incorreta. Tente de novo.", field: "password" };

  const store = await cookies();
  // Entrou de novo no mesmo aparelho: a sessão anterior dele deixa de contar como conectada.
  const previous = store.get(STAFF_COOKIE)?.value;
  if (previous) await db.update(staffSessions).set({ endedAt: new Date() }).where(eq(staffSessions.id, previous));

  const sessionId = newSessionToken();
  await db.insert(staffSessions).values({ id: sessionId, name, device: deviceLabel((await headers()).get("user-agent")) });
  store.set(MASTER_COOKIE, (await masterToken())!, { ...COOKIE_BASE, maxAge: HALF_YEAR });
  store.set(STAFF_COOKIE, sessionId, { ...COOKIE_BASE, maxAge: HALF_YEAR });
  store.set(STAFF_NAME_COOKIE, name, { ...COOKIE_BASE, maxAge: HALF_YEAR * 2 });
  await logActivity({ name }, "entrou no painel");
  redirect("/master");
}

export async function logout() {
  const store = await cookies();
  const sessionId = store.get(STAFF_COOKIE)?.value;
  if (sessionId) {
    const [ended] = await db
      .update(staffSessions)
      .set({ endedAt: new Date() })
      .where(eq(staffSessions.id, sessionId))
      .returning({ name: staffSessions.name });
    if (ended) await logActivity(ended, "saiu do painel");
  }
  store.delete(MASTER_COOKIE);
  store.delete(STAFF_COOKIE);
  redirect("/master/login");
}

// ---------- Viagens ----------

export async function createTrip(_prev: FormState, fd: FormData): Promise<FormState> {
  const staff = await requireMaster();
  const name = cleanName(String(fd.get("name") ?? ""));
  if (!name) return { error: "Dê um nome para a viagem." };
  if (name.length > 60) return { error: "Nome muito longo (máximo 60 caracteres)." };
  const mode: TripMode = fd.get("mode") === "mergulho" ? "mergulho" : "viagem";

  let id: number | undefined;
  for (let attempt = 0; attempt < 5 && !id; attempt++) {
    try {
      const [row] = await db.insert(trips).values({ name, mode, joinCode: makeJoinCode() }).returning({ id: trips.id });
      id = row.id;
    } catch (e) {
      if (attempt === 4) throw e; // colisão de código repetida: improvável
    }
  }
  await logActivity(staff, mode === "viagem" ? "criou a viagem (viagem toda)" : "criou a viagem (por mergulho)", { id: id!, name });
  revalidatePath("/master");
  redirect(`/master/viagens/${id}`);
}

export async function setTripStatus(tripId: number, status: "aberta" | "encerrada") {
  const staff = await requireMaster();
  const [trip] = await db
    .update(trips)
    .set({ status, closedAt: status === "encerrada" ? new Date() : null })
    .where(eq(trips.id, tripId))
    .returning({ id: trips.id, name: trips.name });
  if (trip) await logActivity(staff, status === "encerrada" ? "encerrou a viagem" : "reabriu a viagem", trip);
  revalidatePath("/", "layout");
}

// ---------- Mergulhos ----------

export type SaveDiveInput = {
  tripId: number;
  diveId?: number;
  siteId?: number;
  newSiteName?: string;
  cards: Record<Slot, number | null>;
};

export type SaveDiveResult =
  | { error: string }
  | { ok: true; diveId: number };

export async function saveDive(input: SaveDiveInput): Promise<SaveDiveResult> {
  const staff = await requireMaster();
  const trip = await getTrip(input.tripId);
  if (!trip) return { error: "Viagem não encontrada." };
  if (trip.status === "encerrada") return { error: "A viagem está encerrada. Reabra para editar." };
  if (trip.mode !== "mergulho") return { error: "Nesta viagem todos os bichos já valem. Não há mergulhos para montar." };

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
  const [site] = await db.select({ name: diveSites.name }).from(diveSites).where(eq(diveSites.id, siteId));

  // Cartas: 3 comuns, 2 possíveis e 1 rara, todas diferentes
  for (const slot of SLOTS) {
    if (!input.cards[slot]) {
      const missing = { comum: "as cartas comuns", possivel: "as cartas possíveis", rara: "a carta rara" };
      return { error: `Falta escolher ${missing[SLOT_CATEGORY[slot]]}.` };
    }
  }
  const ids = SLOTS.map((s) => input.cards[s]!);
  if (new Set(ids).size !== ids.length) return { error: "O mesmo bicho foi escolhido duas vezes. Cada carta precisa ser um bicho diferente." };
  const cards = input.cards as Record<Slot, number>;
  const found = await db.select().from(creatures).where(inArray(creatures.id, ids));
  const byId = new Map(found.map((c) => [c.id, c]));

  const existing = input.diveId
    ? (await db.select().from(dives).where(and(eq(dives.id, input.diveId), eq(dives.tripId, trip.id))))[0]
    : undefined;
  if (input.diveId && !existing) return { error: "Mergulho não encontrado." };
  const previous = new Set(existing ? Object.values(diveSlotIds(existing)) : []);

  for (const slot of SLOTS) {
    const c = byId.get(cards[slot]);
    if (!c) return { error: "Uma das cartas não existe mais no catálogo." };
    // A carta já salva no mergulho continua válida mesmo se mudou de categoria depois.
    const cat = SLOT_CATEGORY[slot];
    if (c.category !== cat && !previous.has(c.id)) {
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
      .set({ siteId, ...diveSlotColumns(cards) })
      .where(eq(dives.id, existing.id));
    await logActivity(staff, `editou o Mergulho ${existing.number} (${site?.name ?? "?"}): ${cardNames(byId, cards)}`, trip);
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
          ...diveSlotColumns(cards),
        })
        .returning({ id: dives.id });
      await logActivity(staff, `criou o Mergulho ${next} (${site?.name ?? "?"}): ${cardNames(byId, cards)}`, trip);
      revalidatePath("/", "layout");
      return { ok: true, diveId: row.id };
    } catch (e) {
      if (attempt === 2) throw e;
    }
  }
  return { error: "Não foi possível salvar. Tente de novo." };
}

function cardNames(byId: Map<number, { commonName: string }>, cards: Record<Slot, number>) {
  return SLOTS.map((s) => byId.get(cards[s])?.commonName ?? "?").join(", ");
}

/**
 * Exclui um mergulho criado por engano. Só vale enquanto ninguém marcou nada
 * nele; os mergulhos seguintes são renumerados (3 vira 2, 4 vira 3...).
 */
export async function deleteDive(tripId: number, diveId: number): Promise<{ error: string } | undefined> {
  const staff = await requireMaster();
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
  await logActivity(staff, `excluiu o Mergulho ${dive.number}`, trip);
  revalidatePath("/", "layout");
  redirect(`/master/viagens/${trip.id}`);
}

// ---------- Catálogo ----------

const MAX_PHOTO_BYTES = 3 * 1024 * 1024;

export async function saveCreature(_prev: FormState, fd: FormData): Promise<FormState> {
  const staff = await requireMaster();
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
  const group = String(fd.get("group") ?? "") as CreatureGroup;
  if (!GROUPS.includes(group)) return { error: "Escolha o tipo de animal." };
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

  const values = { commonName, scientificName, tip, category, group, active };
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
  const photoNote = photoData ? " (com foto nova)" : removePhoto ? " (removeu a foto)" : "";
  await logActivity(staff, `${id ? "editou" : "adicionou"} ${commonName} ${id ? "no" : "ao"} catálogo${photoNote}`);

  revalidatePath("/", "layout");
  redirect("/master/catalogo");
}

export async function deleteCreature(id: number): Promise<FormState> {
  const staff = await requireMaster();
  if ((await creatureUsageCount(id)) > 0) {
    return { error: "Esta criatura já foi usada em viagens e não pode ser excluída. Desative-a." };
  }
  const [gone] = await db.delete(creatures).where(eq(creatures.id, id)).returning({ name: creatures.commonName });
  if (gone) await logActivity(staff, `excluiu ${gone.name} do catálogo`);
  revalidatePath("/", "layout");
  redirect("/master/catalogo");
}

// ---------- Participantes ----------

async function openTripOf(participantId: number) {
  const [row] = await db
    .select({ participant: participants, status: trips.status, trip: { id: trips.id, name: trips.name } })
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
  const staff = await requireMaster();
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
  await logActivity(staff, `adicionou ${names.firstName} ${names.lastName} (sem celular)`, trip);
  revalidatePath("/", "layout");
  redirect(`/master/viagens/${trip.id}/participantes/${p.id}`);
}

export async function renameParticipant(participantId: number, _prev: FormState, fd: FormData): Promise<FormState> {
  const staff = await requireMaster();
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
  const before = `${row.participant.firstName} ${row.participant.lastName}`;
  const after = `${names.firstName} ${names.lastName}`;
  if (before !== after) await logActivity(staff, `renomeou ${before} para ${after}`, row.trip);
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function removeParticipant(participantId: number): Promise<FormState> {
  const staff = await requireMaster();
  const row = await openTripOf(participantId);
  if (!row) return { error: "Participante não encontrado." };
  if (row.status === "encerrada") return { error: "A viagem está encerrada. Reabra para editar." };
  await db.delete(participants).where(eq(participants.id, participantId));
  await logActivity(staff, `removeu ${row.participant.firstName} ${row.participant.lastName} da viagem`, row.trip);
  revalidatePath("/", "layout");
  redirect(`/master/viagens/${row.participant.tripId}/participantes`);
}

export async function masterToggleSighting(
  participantId: number,
  diveId: number,
  slot: Slot,
  seen: boolean,
): Promise<{ error?: string }> {
  const staff = await requireMaster();
  const res = await setSighting(participantId, diveId, slot, seen);
  if (!("error" in res)) {
    const row = await openTripOf(participantId);
    const [dive] = await db.select().from(dives).where(eq(dives.id, diveId));
    const creatureId = dive && diveSlotIds(dive)[slot];
    const [c] = creatureId
      ? await db.select({ name: creatures.commonName }).from(creatures).where(eq(creatures.id, creatureId))
      : [];
    if (row && dive) {
      const who = shortName(row.participant.firstName, row.participant.lastName);
      await logActivity(
        staff,
        `${seen ? "marcou" : "desmarcou"} ${c?.name ?? "carta"} (Mergulho ${dive.number}) para ${who}`,
        row.trip,
      );
    }
  }
  revalidatePath("/", "layout");
  return "error" in res ? { error: res.error } : {};
}

// ---------- Demonstração e exclusão de viagem ----------

/** Modo "viagem toda": o staff marca um bicho por quem está sem celular. */
export async function masterToggleCreature(
  participantId: number,
  creatureId: number,
  seen: boolean,
): Promise<{ error?: string }> {
  const staff = await requireMaster();
  const res = await setTripSighting(participantId, creatureId, seen);
  if (!("error" in res)) {
    const row = await openTripOf(participantId);
    const [c] = await db.select({ name: creatures.commonName }).from(creatures).where(eq(creatures.id, creatureId));
    if (row) {
      const who = shortName(row.participant.firstName, row.participant.lastName);
      await logActivity(staff, `${seen ? "marcou" : "desmarcou"} ${c?.name ?? "bicho"} para ${who}`, row.trip);
    }
  }
  revalidatePath("/", "layout");
  return "error" in res ? { error: res.error } : {};
}

export async function createDemo() {
  const staff = await requireMaster();
  const id = await createDemoTrip();
  const trip = await getTrip(id);
  if (trip) await logActivity(staff, "criou a viagem de demonstração", trip);
  revalidatePath("/", "layout");
  redirect(`/master/viagens/${id}`);
}

/** Apaga a viagem com mergulhos, participantes e avistamentos. Útil para testes. */
export async function deleteTrip(tripId: number) {
  const staff = await requireMaster();
  const [gone] = await db.delete(trips).where(eq(trips.id, tripId)).returning({ name: trips.name });
  if (gone) await logActivity(staff, "excluiu a viagem", { id: null, name: gone.name });
  revalidatePath("/", "layout");
  redirect("/master");
}
