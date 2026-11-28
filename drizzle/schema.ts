import { boolean, double, index, int, mysqlEnum, mysqlTable, text, timestamp, varchar } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * Extend this file with additional tables as your product grows.
 * Columns use camelCase to match both database fields and generated types.
 */
export const users = mysqlTable("users", {
  /**
   * Surrogate primary key. Auto-incremented numeric value managed by the database.
   * Use this for relations between tables.
   */
  id: int("id").autoincrement().primaryKey(),
  /** Manus OAuth identifier (openId) returned from the OAuth callback. Unique per user. */
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * Real facility records ingested from a permitted source (currently OpenStreetMap via Overpass).
 * Never contains generated data. Facilities are NOT doctors: no doctor affiliation is stored.
 */
export const facilities = mysqlTable("facilities", {
  id: varchar("id", { length: 64 }).primaryKey(), // e.g. "osm:node/123"
  sourceId: varchar("sourceId", { length: 32 }).notNull(),
  sourceRef: varchar("sourceRef", { length: 64 }).notNull(),
  name: varchar("name", { length: 300 }).notNull(),
  category: mysqlEnum("category", ["hospital", "clinic", "diagnostic", "pharmacy"]).notNull(),
  subtype: varchar("subtype", { length: 80 }),
  speciality: varchar("speciality", { length: 300 }), // as tagged in source, facility-level
  lat: double("lat").notNull(),
  lng: double("lng").notNull(),
  street: varchar("street", { length: 300 }),
  locality: varchar("locality", { length: 150 }),
  postcode: varchar("postcode", { length: 16 }),
  addressFull: varchar("addressFull", { length: 500 }),
  phone: varchar("phone", { length: 200 }),
  website: varchar("website", { length: 500 }),
  openingHours: varchar("openingHours", { length: 500 }),
  operator: varchar("operator", { length: 200 }),
  emergencyTag: varchar("emergencyTag", { length: 16 }),
  sourceUpdatedAt: timestamp("sourceUpdatedAt"), // last edit of the record in the source
  sourceCheckDate: varchar("sourceCheckDate", { length: 16 }), // check_date tag if a mapper recorded one
  fetchedAt: timestamp("fetchedAt").notNull(),
  verificationStatus: mysqlEnum("verificationStatus", ["verified", "source_listed", "unavailable"]).default("source_listed").notNull(),
  verifiedAt: timestamp("verifiedAt"), // only set by an official registry confirmation
  active: boolean("active").default(true).notNull(),
}, (t) => ({ catIdx: index("fac_cat").on(t.category, t.active), nameIdx: index("fac_name").on(t.name) }));

export const sourceRuns = mysqlTable("source_runs", {
  id: int("id").autoincrement().primaryKey(),
  sourceId: varchar("sourceId", { length: 32 }).notNull(),
  status: mysqlEnum("status", ["running", "success", "failed"]).notNull(),
  trigger: varchar("trigger", { length: 16 }).notNull(),
  startedAt: timestamp("startedAt").defaultNow().notNull(),
  finishedAt: timestamp("finishedAt"),
  fetched: int("fetched").default(0).notNull(),
  upserted: int("upserted").default(0).notNull(),
  deactivated: int("deactivated").default(0).notNull(),
  excludedNoName: int("excludedNoName").default(0).notNull(),
  sourceTimestamp: varchar("sourceTimestamp", { length: 40 }),
  error: text("error"),
});

export const listingReports = mysqlTable("listing_reports", {
  id: int("id").autoincrement().primaryKey(),
  facilityId: varchar("facilityId", { length: 64 }).notNull(),
  reason: mysqlEnum("reason", ["wrong_phone", "wrong_address", "closed", "wrong_location", "wrong_category", "duplicate", "other"]).notNull(),
  details: varchar("details", { length: 1000 }),
  status: mysqlEnum("status", ["open", "reviewed", "resolved", "rejected"]).default("open").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});