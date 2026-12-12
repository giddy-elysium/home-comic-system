import { sql } from "drizzle-orm";
import { check, index, integer, real, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

export const sources = ["catalogue", "user"] as const;
export const issueKinds = ["main", "annual", "special", "one-shot", "collected"] as const;

export const publishers = sqliteTable("publishers", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  key: text("key").notNull().unique(),
  name: text("name").notNull()
});

export const series = sqliteTable(
  "series",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    key: text("key").notNull().unique(),
    publisherId: integer("publisher_id")
      .notNull()
      .references(() => publishers.id),
    title: text("title").notNull(),
    startYear: integer("start_year").notNull(),
    endYear: integer("end_year"),
    source: text("source", { enum: sources }).notNull(),
    sourceUrl: text("source_url"),
    /** Your correction of the title. A catalogue refresh never changes it, and it is shown instead. */
    correctedTitle: text("corrected_title")
  },
  (table) => [
    index("series_publisher_idx").on(table.publisherId),
    check("series_years", sql`${table.endYear} IS NULL OR ${table.endYear} >= ${table.startYear}`)
  ]
);

export const issues = sqliteTable(
  "issues",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    seriesId: integer("series_id")
      .notNull()
      .references(() => series.id),
    key: text("key").notNull(),
    label: text("label").notNull(),
    kind: text("kind", { enum: issueKinds }).notNull(),
    sortKey: real("sort_key").notNull(),
    title: text("title").notNull(),
    releaseDate: text("release_date"),
    source: text("source", { enum: sources }).notNull(),
    sourceUrl: text("source_url"),
    /** Your corrections. A catalogue refresh never changes them, and they are shown instead. */
    correctedTitle: text("corrected_title"),
    correctedReleaseDate: text("corrected_release_date")
  },
  (table) => [
    uniqueIndex("issues_series_key_idx").on(table.seriesId, table.key),
    check("issues_release_date", sql`${table.releaseDate} IS NULL OR ${table.releaseDate} GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'`)
  ]
);

export const editions = sqliteTable(
  "editions",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    issueId: integer("issue_id")
      .notNull()
      .references(() => issues.id),
    key: text("key").notNull(),
    name: text("name").notNull(),
    printing: integer("printing").notNull().default(1),
    isDefault: integer("is_default", { mode: "boolean" }).notNull().default(false),
    imageUrl: text("image_url"),
    imageWidth: integer("image_width"),
    imageHeight: integer("image_height"),
    source: text("source", { enum: sources }).notNull()
  },
  (table) => [
    uniqueIndex("editions_issue_key_idx").on(table.issueId, table.key),
    uniqueIndex("editions_one_default_idx")
      .on(table.issueId)
      .where(sql`${table.isDefault} = 1`),
    check("editions_printing", sql`${table.printing} >= 1`)
  ]
);

const timestamp = (name: string) =>
  integer(name, { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date());

export const copies = sqliteTable(
  "copies",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    issueId: integer("issue_id")
      .notNull()
      .references(() => issues.id),
    editionId: integer("edition_id").references(() => editions.id),
    condition: text("condition"),
    grade: real("grade"),
    certificate: text("certificate"),
    signature: text("signature"),
    location: text("location"),
    pricePaidCents: integer("price_paid_cents"),
    purchaseDate: text("purchase_date"),
    notes: text("notes"),
    createdAt: timestamp("created_at"),
    updatedAt: timestamp("updated_at")
  },
  (table) => [
    index("copies_issue_idx").on(table.issueId),
    check("copies_price", sql`${table.pricePaidCents} IS NULL OR ${table.pricePaidCents} >= 0`),
    check("copies_purchase_date", sql`${table.purchaseDate} IS NULL OR ${table.purchaseDate} GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'`)
  ]
);

export const wishlistEntries = sqliteTable(
  "wishlist_entries",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    issueId: integer("issue_id")
      .notNull()
      .references(() => issues.id),
    editionId: integer("edition_id").references(() => editions.id),
    createdAt: timestamp("created_at"),
    acquiredAt: integer("acquired_at", { mode: "timestamp" })
  },
  (table) => [
    uniqueIndex("wishlist_one_open_idx")
      .on(table.issueId, sql`coalesce(${table.editionId}, 0)`)
      .where(sql`${table.acquiredAt} IS NULL`)
  ]
);

export const readingStatuses = sqliteTable(
  "reading_statuses",
  {
    issueId: integer("issue_id")
      .primaryKey()
      .references(() => issues.id),
    read: integer("read", { mode: "boolean" }).notNull(),
    rating: integer("rating"),
    updatedAt: timestamp("updated_at")
  },
  (table) => [check("reading_rating", sql`${table.rating} IS NULL OR ${table.rating} BETWEEN 1 AND 5`)]
);
