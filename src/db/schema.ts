import {
  pgTable,
  pgEnum,
  serial,
  integer,
  text,
  boolean,
  timestamp,
  customType,
  primaryKey,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";

const bytea = customType<{ data: Buffer }>({
  dataType: () => "bytea",
});

/** Categoria da criatura no catálogo. */
export const categoryEnum = pgEnum("category", ["comum", "possivel", "rara"]);
/** Tipo de animal, para agrupar a lista de bichos. */
export const creatureGroupEnum = pgEnum("creature_group", ["peixe", "raia", "molusco", "crustaceo", "tartaruga", "outro"]);
/** Espaço de carta dentro de um mergulho. Os pontos saem do espaço (1, 2, 3). */
/** Lugar da carta no mergulho: 3 comuns, 2 possíveis e 1 rara. Os primeiros nomes vêm da versão de 3 cartas. */
export const slotEnum = pgEnum("slot", ["comum", "possivel", "rara", "comum2", "comum3", "possivel2"]);
export const tripStatusEnum = pgEnum("trip_status", ["aberta", "encerrada"]);
/**
 * Como a viagem pontua. "viagem": todos os bichos ativos do catálogo valem a
 * viagem inteira, cada um marcado uma vez. "mergulho": 6 cartas por mergulho.
 */
export const tripModeEnum = pgEnum("trip_mode", ["viagem", "mergulho"]);

export const creatures = pgTable("creature", {
  id: serial("id").primaryKey(),
  commonName: text("common_name").notNull(),
  scientificName: text("scientific_name"),
  category: categoryEnum("category").notNull(),
  group: creatureGroupEnum("group").notNull().default("peixe"),
  /** "Sobre o bicho": texto curto da carta impressa (coluna antiga "tip"). */
  tip: text("tip"),
  active: boolean("active").notNull().default(true),
  hasPhoto: boolean("has_photo").notNull().default(false),
  /** Sobe a cada novo upload; vai na URL da foto para invalidar o cache. */
  photoVersion: integer("photo_version").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Foto guardada no próprio banco: um serviço a menos para configurar. */
export const creaturePhotos = pgTable("creature_photo", {
  creatureId: integer("creature_id")
    .primaryKey()
    .references(() => creatures.id, { onDelete: "cascade" }),
  mime: text("mime").notNull(),
  data: bytea("data").notNull(),
  width: integer("width").notNull(),
  height: integer("height").notNull(),
});

export const trips = pgTable("trip", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  joinCode: text("join_code").notNull().unique(),
  status: tripStatusEnum("status").notNull().default("aberta"),
  mode: tripModeEnum("mode").notNull().default("viagem"),
  closedAt: timestamp("closed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const diveSites = pgTable("dive_site", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const dives = pgTable(
  "dive",
  {
    id: serial("id").primaryKey(),
    tripId: integer("trip_id")
      .notNull()
      .references(() => trips.id, { onDelete: "cascade" }),
    number: integer("number").notNull(),
    siteId: integer("site_id")
      .notNull()
      .references(() => diveSites.id),
    commonCreatureId: integer("common_creature_id")
      .notNull()
      .references(() => creatures.id),
    possibleCreatureId: integer("possible_creature_id")
      .notNull()
      .references(() => creatures.id),
    rareCreatureId: integer("rare_creature_id")
      .notNull()
      .references(() => creatures.id),
    // Cartas extras (comum 2 e 3, possível 2). Vazias nos mergulhos criados quando eram só 3 cartas.
    common2CreatureId: integer("common2_creature_id").references(() => creatures.id),
    common3CreatureId: integer("common3_creature_id").references(() => creatures.id),
    possible2CreatureId: integer("possible2_creature_id").references(() => creatures.id),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("dive_trip_number").on(t.tripId, t.number)],
);

export const participants = pgTable(
  "participant",
  {
    id: serial("id").primaryKey(),
    tripId: integer("trip_id")
      .notNull()
      .references(() => trips.id, { onDelete: "cascade" }),
    firstName: text("first_name").notNull(),
    lastName: text("last_name").notNull(),
    /** Nome completo normalizado (sem acento, minúsculo): único por viagem. */
    nameKey: text("name_key").notNull(),
    avatarSeed: text("avatar_seed").notNull(),
    /** Fica no cookie do celular. Entrar de novo com o mesmo nome devolve o mesmo token. */
    sessionToken: text("session_token").notNull().unique(),
    seenIntro: boolean("seen_intro").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("participant_trip_name").on(t.tripId, t.nameKey)],
);

export const sightings = pgTable(
  "sighting",
  {
    participantId: integer("participant_id")
      .notNull()
      .references(() => participants.id, { onDelete: "cascade" }),
    diveId: integer("dive_id")
      .notNull()
      .references(() => dives.id, { onDelete: "cascade" }),
    slot: slotEnum("slot").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.participantId, t.diveId, t.slot] })],
);

/** Avistamento no modo "viagem toda": o bicho conta uma vez por participante na viagem. */
export const tripSightings = pgTable(
  "trip_sighting",
  {
    participantId: integer("participant_id")
      .notNull()
      .references(() => participants.id, { onDelete: "cascade" }),
    creatureId: integer("creature_id")
      .notNull()
      .references(() => creatures.id),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.participantId, t.creatureId] })],
);

/** Quem entrou no painel do staff: um registro por login (o cookie guarda o id). */
export const staffSessions = pgTable("staff_session", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  /** Tipo de aparelho (iPhone, Android, computador…), só para identificar. */
  device: text("device"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  lastSeenAt: timestamp("last_seen_at", { withTimezone: true }).notNull().defaultNow(),
  endedAt: timestamp("ended_at", { withTimezone: true }),
});

/** Registro do que o staff fez no painel. O texto já sai pronto para ler. */
export const activity = pgTable(
  "activity",
  {
    id: serial("id").primaryKey(),
    at: timestamp("at", { withTimezone: true }).notNull().defaultNow(),
    staffName: text("staff_name").notNull(),
    /** Fica nulo se a viagem for excluída; o nome dela continua em tripName. */
    tripId: integer("trip_id").references(() => trips.id, { onDelete: "set null" }),
    tripName: text("trip_name"),
    text: text("text").notNull(),
  },
  (t) => [index("activity_at").on(t.at), index("activity_trip").on(t.tripId, t.at)],
);

export type Category = (typeof categoryEnum.enumValues)[number];
export type CreatureGroup = (typeof creatureGroupEnum.enumValues)[number];
export type Slot = (typeof slotEnum.enumValues)[number];
export type TripMode = (typeof tripModeEnum.enumValues)[number];
export type Creature = typeof creatures.$inferSelect;
export type Trip = typeof trips.$inferSelect;
export type Dive = typeof dives.$inferSelect;
export type Participant = typeof participants.$inferSelect;
