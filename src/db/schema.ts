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
  real,
} from "drizzle-orm/pg-core";

const bytea = customType<{ data: Buffer }>({
  dataType: () => "bytea",
});

/** Categoria da criatura no catálogo. */
export const categoryEnum = pgEnum("category", ["comum", "possivel", "rara"]);
/** Espaço de carta dentro de um mergulho. Os pontos saem do espaço (1, 2, 3). */
export const slotEnum = pgEnum("slot", ["comum", "possivel", "rara"]);
export const tripStatusEnum = pgEnum("trip_status", ["aberta", "encerrada"]);

export const creatures = pgTable("creature", {
  id: serial("id").primaryKey(),
  commonName: text("common_name").notNull(),
  scientificName: text("scientific_name"),
  category: categoryEnum("category").notNull(),
  /** "Sobre o bicho": texto curto da carta impressa (coluna antiga "tip"). */
  tip: text("tip"),
  active: boolean("active").notNull().default(true),
  hasPhoto: boolean("has_photo").notNull().default(false),
  /** Sobe a cada novo upload; vai na URL da foto para invalidar o cache. */
  photoVersion: integer("photo_version").notNull().default(0),
  /** Enquadramento da foto na carta: centro (0–1) e zoom (1 = foto inteira cobrindo a área). */
  cropX: real("crop_x").notNull().default(0.5),
  cropY: real("crop_y").notNull().default(0.5),
  cropZoom: real("crop_zoom").notNull().default(1),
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

export type Category = (typeof categoryEnum.enumValues)[number];
export type Creature = typeof creatures.$inferSelect;
export type Trip = typeof trips.$inferSelect;
export type Dive = typeof dives.$inferSelect;
export type Participant = typeof participants.$inferSelect;
