import { sql } from "drizzle-orm";
import { z } from "zod";

import aManAmongYe from "./catalog/a-man-among-ye-2020.json";
import newMutants from "./catalog/new-mutants-2019.json";
import { editions, issueKinds, issues, publishers, series } from "../schema";
import type { relations } from "../relations";
import type { BetterSQLite3Database } from "drizzle-orm/better-sqlite3";

const key = z
  .string()
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Keys are lower case letters and digits joined by hyphens.")
  .refine((value) => value !== "new", "`new` is kept for the add pages.");

const months = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];

export function normaliseReleaseDate(text: string): string | null {
  const value = text.trim();
  if (value === "") return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value))) return value;

  const match = /^([A-Za-z]+)\s+(\d{1,2}),\s*(\d{4})$/.exec(value);
  const month = match ? months.indexOf(match[1].toLowerCase()) + 1 : 0;
  if (!match || month === 0) throw new Error(`Unrecognised release date: ${text}`);

  const iso = `${match[3]}-${String(month).padStart(2, "0")}-${match[2].padStart(2, "0")}`;
  const date = new Date(`${iso}T00:00:00Z`);
  if (date.getUTCDate() !== Number(match[2])) throw new Error(`Unrecognised release date: ${text}`);
  return iso;
}

const seedEdition = z.object({
  key,
  name: z.string().min(1),
  printing: z.number().int().min(1).default(1),
  default: z.boolean().default(false),
  imageUrl: z.string().optional(),
  imageWidth: z.number().int().positive().optional(),
  imageHeight: z.number().int().positive().optional()
});

const seedIssue = z.object({
  key,
  label: z.string().min(1),
  kind: z.enum(issueKinds),
  sortKey: z.number(),
  title: z.string().min(1),
  releaseDate: z.string().default("").transform(normaliseReleaseDate),
  issueUrl: z.string().optional(),
  editions: z
    .array(seedEdition)
    .min(1)
    .refine((list) => list.filter((edition) => edition.default).length === 1, "Each issue needs exactly one default edition.")
});

export const seedRun = z.object({
  key,
  title: z.string().min(1),
  publisher: z.object({ key, name: z.string().min(1) }),
  startYear: z.number().int(),
  endYear: z.number().int().nullable().default(null),
  sourceUrl: z.string().optional(),
  issues: z.array(seedIssue).refine((list) => new Set(list.map((issue) => issue.key)).size === list.length, "Issue keys must be unique in a run.")
});

export type SeedRun = z.input<typeof seedRun>;

export const catalogueSeed: SeedRun[] = [newMutants, aManAmongYe] as SeedRun[];

type Db = BetterSQLite3Database<typeof relations>;

const excluded = (column: string) => sql.raw(`excluded.${column}`);
/** A refresh that lacks a value keeps the one already stored, rather than clearing it. */
const excludedOrKept = (table: string, column: string) => sql.raw(`coalesce(excluded.${column}, ${table}.${column})`);
const keptWithImage = (column: string) => sql.raw(`CASE WHEN excluded.image_url IS NULL THEN editions.${column} ELSE excluded.${column} END`);

export function seedCatalogue(db: Db, runs: SeedRun[] = catalogueSeed) {
  const parsed = runs.map((run) => seedRun.parse(run));

  db.transaction((tx) => {
    for (const run of parsed) {
      const publisher = tx
        .insert(publishers)
        .values(run.publisher)
        .onConflictDoUpdate({ target: publishers.key, set: { name: excluded("name") } })
        .returning({ id: publishers.id })
        .get();

      const seriesRow = tx
        .insert(series)
        .values({
          key: run.key,
          publisherId: publisher.id,
          title: run.title,
          startYear: run.startYear,
          endYear: run.endYear,
          source: "catalogue",
          sourceUrl: run.sourceUrl ?? null
        })
        .onConflictDoUpdate({
          target: series.key,
          set: {
            publisherId: excluded("publisher_id"),
            title: excluded("title"),
            startYear: excluded("start_year"),
            endYear: excluded("end_year"),
            sourceUrl: excluded("source_url")
          }
        })
        .returning({ id: series.id })
        .get();

      for (const issue of run.issues) {
        const issueRow = tx
          .insert(issues)
          .values({
            seriesId: seriesRow.id,
            key: issue.key,
            label: issue.label,
            kind: issue.kind,
            sortKey: issue.sortKey,
            title: issue.title,
            releaseDate: issue.releaseDate,
            source: "catalogue",
            sourceUrl: issue.issueUrl ?? null
          })
          .onConflictDoUpdate({
            target: [issues.seriesId, issues.key],
            set: {
              label: excluded("label"),
              kind: excluded("kind"),
              sortKey: excluded("sort_key"),
              title: excluded("title"),
              releaseDate: excludedOrKept("issues", "release_date"),
              sourceUrl: excluded("source_url")
            }
          })
          .returning({ id: issues.id })
          .get();

        const defaultKey = issue.editions.find((edition) => edition.default)!.key;
        tx.update(editions)
          .set({ isDefault: false })
          .where(sql`${editions.issueId} = ${issueRow.id} AND ${editions.key} <> ${defaultKey}`)
          .run();

        for (const edition of issue.editions) {
          tx.insert(editions)
            .values({
              issueId: issueRow.id,
              key: edition.key,
              name: edition.name,
              printing: edition.printing,
              isDefault: edition.default,
              imageUrl: edition.imageUrl ?? null,
              imageWidth: edition.imageWidth ?? null,
              imageHeight: edition.imageHeight ?? null,
              source: "catalogue"
            })
            .onConflictDoUpdate({
              target: [editions.issueId, editions.key],
              set: {
                name: excluded("name"),
                printing: excluded("printing"),
                isDefault: excluded("is_default"),
                imageUrl: excludedOrKept("editions", "image_url"),
                imageWidth: keptWithImage("image_width"),
                imageHeight: keptWithImage("image_height")
              }
            })
            .run();
        }
      }
    }
  });
}
