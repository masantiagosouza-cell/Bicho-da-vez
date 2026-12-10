import "server-only";
import { notFound, redirect } from "next/navigation";
import { diveSightingCount, getDive, getTrip, listCreatures, listDives, listSites } from "@/lib/data";
import type { Category } from "@/db/schema";

/** Dados da tela de mergulho (novo ou edição). */
export async function loadDiveEditor(tripId: number, diveId?: number) {
  const trip = await getTrip(tripId);
  if (!trip) notFound();
  if (trip.status === "encerrada") redirect(`/master/viagens/${trip.id}`);
  const dive = diveId ? await getDive(trip.id, diveId) : null;
  if (diveId && !dive) notFound();
  if (dive && (await diveSightingCount(dive.id)) > 0) redirect(`/master/viagens/${trip.id}`);

  const [sites, all, dives] = await Promise.all([listSites(), listCreatures(), listDives(trip.id)]);

  const selected: Record<Category, number | null> = {
    comum: dive?.commonCreatureId ?? null,
    possivel: dive?.possibleCreatureId ?? null,
    rara: dive?.rareCreatureId ?? null,
  };
  const selectedIds = new Set(Object.values(selected));

  // "Usado no Mergulho N": outros mergulhos desta viagem.
  const usedIn: Record<number, number[]> = {};
  for (const d of dives) {
    if (d.id === dive?.id) continue;
    for (const c of Object.values(d.cards)) (usedIn[c.id] ??= []).push(d.number);
  }

  const creatures = all
    .filter((c) => c.active || selectedIds.has(c.id))
    .map((c) => ({
      id: c.id,
      commonName: c.commonName,
      scientificName: c.scientificName,
      category: c.category,
      hasPhoto: c.hasPhoto,
      photoVersion: c.photoVersion,
      usedIn: usedIn[c.id] ?? [],
    }));

  return {
    trip: { id: trip.id, name: trip.name },
    dive: dive ? { id: dive.id, number: dive.number, siteId: dive.siteId } : null,
    nextNumber: (dives.at(-1)?.number ?? 0) + 1,
    sites: sites.map((s) => ({ id: s.id, name: s.name })),
    creatures,
    selected,
  };
}

export type DiveEditorData = Awaited<ReturnType<typeof loadDiveEditor>>;
