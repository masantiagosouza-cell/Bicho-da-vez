import type { Dive, Slot } from "@/db/schema";

/** Ids das criaturas de cada lugar do mergulho. Mergulhos antigos (3 cartas) não têm os extras. */
export function diveSlotIds(d: Dive): Partial<Record<Slot, number>> {
  const ids: Partial<Record<Slot, number>> = {
    comum: d.commonCreatureId,
    comum2: d.common2CreatureId ?? undefined,
    comum3: d.common3CreatureId ?? undefined,
    possivel: d.possibleCreatureId,
    possivel2: d.possible2CreatureId ?? undefined,
    rara: d.rareCreatureId,
  };
  for (const k of Object.keys(ids) as Slot[]) if (ids[k] === undefined) delete ids[k];
  return ids;
}

/** Colunas do mergulho a partir das 6 cartas escolhidas. */
export function diveSlotColumns(cards: Record<Slot, number>) {
  return {
    commonCreatureId: cards.comum,
    common2CreatureId: cards.comum2,
    common3CreatureId: cards.comum3,
    possibleCreatureId: cards.possivel,
    possible2CreatureId: cards.possivel2,
    rareCreatureId: cards.rara,
  };
}
