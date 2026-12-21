import type { Category, CreatureGroup, Slot, TripMode } from "@/db/schema";

export const CATEGORIES: Category[] = ["comum", "possivel", "rara"];

export const CATEGORY_LABEL: Record<Category, string> = {
  comum: "Comum",
  possivel: "Possível",
  rara: "Raro",
};

/** Tipos de animal, na ordem em que aparecem na lista de bichos. */
export const GROUPS: CreatureGroup[] = ["peixe", "raia", "molusco", "crustaceo", "tartaruga", "outro"];

export const GROUP_LABEL: Record<CreatureGroup, string> = {
  peixe: "Peixes",
  raia: "Raias e tubarões",
  molusco: "Moluscos",
  crustaceo: "Crustáceos",
  tartaruga: "Tartarugas",
  outro: "Outros invertebrados",
};

/** Exemplos para ajudar o staff a classificar no catálogo. */
export const GROUP_HINT: Record<CreatureGroup, string> = {
  peixe: "frade, salema, cavalo-marinho, moreia",
  raia: "raias, cações",
  molusco: "polvo, lula, nudibrânquio",
  crustaceo: "caranguejo, lagosta, camarão",
  tartaruga: "tartaruga-verde, de pente",
  outro: "estrela, ouriço, pepino-do-mar, verme, coral",
};

/** "3 comuns", "2 possíveis", "7 raros". */
export const CATEGORY_PLURAL: Record<Category, string> = { comum: "comuns", possivel: "possíveis", rara: "raros" };

/** Para frases: "a carta rara", "a carta possível". */
export const CATEGORY_NOUN: Record<Category, string> = {
  comum: "comum",
  possivel: "possível",
  rara: "rara",
};

/** Pontos por categoria de carta. Comum 1, possível 2, rara 3. */
export const SLOT_POINTS: Record<Category, number> = {
  comum: 1,
  possivel: 2,
  rara: 3,
};

/** As 6 cartas de um mergulho, na ordem em que aparecem: 3 comuns, 2 possíveis e 1 rara. */
export const SLOTS: Slot[] = ["comum", "comum2", "comum3", "possivel", "possivel2", "rara"];

export const SLOT_CATEGORY: Record<Slot, Category> = {
  comum: "comum",
  comum2: "comum",
  comum3: "comum",
  possivel: "possivel",
  possivel2: "possivel",
  rara: "rara",
};

/** Quantas cartas de cada categoria um mergulho tem. */
export const CARDS_PER_CATEGORY: Record<Category, number> = { comum: 3, possivel: 2, rara: 1 };

export const slotPoints = (slot: Slot) => SLOT_POINTS[SLOT_CATEGORY[slot]];

/** Tela principal do participante: a lista de bichos (viagem toda) ou os mergulhos. */
export function gamePath(trip: { joinCode: string; mode: TripMode }): string {
  return `/v/${trip.joinCode}/${trip.mode === "viagem" ? "bichos" : "mergulhos"}`;
}

/**
 * Normaliza um nome completo para comparação: sem acentos, minúsculo,
 * espaços colapsados. "Ána  PEREIRA" e "ana pereira" viram a mesma chave.
 */
export function nameKey(firstName: string, lastName: string): string {
  return `${firstName} ${lastName}`
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

/** Limpa espaços extras mantendo a grafia digitada. */
export function cleanName(s: string): string {
  return s.replace(/\s+/g, " ").trim();
}

/** "Ana Pereira" → "Ana P." */
export function shortName(firstName: string, lastName: string): string {
  const initial = lastName.trim().charAt(0).toUpperCase();
  return initial ? `${firstName} ${initial}.` : firstName;
}

export type RankInput = {
  participantId: number;
  /** Categoria de cada avistamento (da carta no modo por mergulho, do bicho no modo viagem toda). */
  sightings: { category: Category }[];
};

export type RankRow = {
  participantId: number;
  points: number;
  rares: number;
  /** Posição com empate compartilhado: 1, 1, 3... */
  position: number;
};

/**
 * Ordena por pontos e, no empate, por número de raros. Quem continuar
 * empatado nos dois critérios divide a mesma posição.
 */
export function computeRanking(inputs: RankInput[]): RankRow[] {
  const rows = inputs.map((p) => ({
    participantId: p.participantId,
    points: p.sightings.reduce((sum, s) => sum + SLOT_POINTS[s.category], 0),
    rares: p.sightings.filter((s) => s.category === "rara").length,
    position: 0,
  }));
  rows.sort((a, b) => b.points - a.points || b.rares - a.rares);
  rows.forEach((row, i) => {
    const prev = rows[i - 1];
    row.position =
      prev && prev.points === row.points && prev.rares === row.rares
        ? prev.position
        : i + 1;
  });
  return rows;
}

/** Vencedores: todos na posição 1, desde que alguém tenha pontuado. */
export function winners<T extends RankRow>(ranking: T[]): T[] {
  return ranking.filter((r) => r.position === 1 && r.points > 0);
}

const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

/** Código curto da viagem, usado no link e no QR. */
export function makeJoinCode(length = 6): string {
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  return Array.from(bytes, (b) => CODE_ALPHABET[b % CODE_ALPHABET.length]).join("");
}

/**
 * Degraus do pódio: as posições 1, 2 e 3 de quem pontuou. Empatados dividem
 * o mesmo degrau (ex.: posições 1, 1, 3 → degrau 1 com dois, degrau 3 com um;
 * o degrau 2 fica vazio, como numa competição).
 */
export function podiumSteps<T extends RankRow>(ranking: T[]): { position: 1 | 2 | 3; rows: T[] }[] {
  return ([1, 2, 3] as const)
    .map((position) => ({ position, rows: ranking.filter((r) => r.position === position && r.points > 0) }))
    .filter((s) => s.rows.length > 0);
}

/** "Ana", "Ana e Bia", "Ana, Bia e Caio". */
export function joinNames(names: string[]): string {
  if (names.length <= 1) return names[0] ?? "";
  return `${names.slice(0, -1).join(", ")} e ${names.at(-1)}`;
}
