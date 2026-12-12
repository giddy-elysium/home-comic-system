import "server-only";

import { and, count, eq, isNull, sql } from "drizzle-orm";

import type { CollectionState, IssueStatus } from "@/lib/collection";
import { getDb } from "@/db";
import { copies, editions, readingStatuses, wishlistEntries } from "@/db/schema";

const noDetails = and(
  isNull(copies.condition),
  isNull(copies.grade),
  isNull(copies.certificate),
  isNull(copies.signature),
  isNull(copies.location),
  isNull(copies.pricePaidCents),
  isNull(copies.purchaseDate),
  isNull(copies.notes)
);

export class CopiesHaveDetailsError extends Error {
  constructor() {
    super("This issue has copies with details recorded. Remove them on the issue page first.");
  }
}

export function readCollection(): CollectionState {
  const db = getDb();
  const state: CollectionState = {};
  for (const { issueId } of db.select({ issueId: wishlistEntries.issueId }).from(wishlistEntries).where(isNull(wishlistEntries.acquiredAt)).all()) {
    state[issueId] = "wanted";
  }
  for (const { issueId } of db.selectDistinct({ issueId: copies.issueId }).from(copies).all()) {
    state[issueId] = "owned";
  }
  return state;
}

export function writeIssueStatus(issueId: number, status: IssueStatus | null) {
  const now = new Date();

  getDb().transaction((tx) => {
    const owned = tx.select({ n: count() }).from(copies).where(eq(copies.issueId, issueId)).get()!.n > 0;

    if (status === "owned") {
      if (!owned) {
        const covers = tx.select({ id: editions.id }).from(editions).where(eq(editions.issueId, issueId)).all();
        tx.insert(copies)
          .values({ issueId, editionId: covers.length === 1 ? covers[0].id : null, createdAt: now, updatedAt: now })
          .run();
      }
      tx.update(wishlistEntries)
        .set({ acquiredAt: now })
        .where(and(eq(wishlistEntries.issueId, issueId), isNull(wishlistEntries.acquiredAt)))
        .run();
      return;
    }

    tx.delete(copies)
      .where(and(eq(copies.issueId, issueId), noDetails))
      .run();
    if (tx.select({ n: count() }).from(copies).where(eq(copies.issueId, issueId)).get()!.n > 0) throw new CopiesHaveDetailsError();

    if (status === "wanted") {
      tx.insert(wishlistEntries)
        .values({ issueId, editionId: null, createdAt: now })
        .onConflictDoNothing({
          target: [wishlistEntries.issueId, sql`coalesce(${wishlistEntries.editionId}, 0)`],
          where: sql`${wishlistEntries.acquiredAt} IS NULL`
        })
        .run();
    } else {
      tx.delete(wishlistEntries)
        .where(and(eq(wishlistEntries.issueId, issueId), isNull(wishlistEntries.acquiredAt)))
        .run();
    }
  });
}

export type CoverState = {
  /** Copies you own of each cover, by edition id. */
  owned: Record<number, number>;
  wanted: Record<number, true>;
  /** Copies whose cover wasn't recorded, by issue id, such as ones marked owned before covers could be picked. */
  unknown: Record<number, number>;
};

export function readCoverState(seriesId: number): CoverState {
  const client = getDb().$client;
  const state: CoverState = { owned: {}, wanted: {}, unknown: {} };

  const copyRows = client
    .prepare(
      "SELECT c.issue_id AS issueId, c.edition_id AS editionId, count(*) AS n FROM copies c JOIN issues i ON i.id = c.issue_id WHERE i.series_id = ? GROUP BY c.issue_id, c.edition_id"
    )
    .all(seriesId) as { issueId: number; editionId: number | null; n: number }[];
  for (const row of copyRows) {
    if (row.editionId === null) state.unknown[row.issueId] = row.n;
    else state.owned[row.editionId] = row.n;
  }

  const wantedRows = client
    .prepare(
      "SELECT w.edition_id AS editionId FROM wishlist_entries w JOIN issues i ON i.id = w.issue_id WHERE i.series_id = ? AND w.acquired_at IS NULL AND w.edition_id IS NOT NULL"
    )
    .all(seriesId) as { editionId: number }[];
  for (const row of wantedRows) state.wanted[row.editionId] = true;

  return state;
}

/**
 * Marks one cover of an issue owned or wanted, or clears it. Owning a cover uses a copy whose cover
 * wasn't recorded, if there is one, rather than adding a second copy of the same book.
 */
export function writeCoverStatus(issueId: number, editionId: number, status: IssueStatus | null) {
  const now = new Date();
  const ofCover = and(eq(copies.issueId, issueId), eq(copies.editionId, editionId));
  const openWant = and(eq(wishlistEntries.issueId, issueId), eq(wishlistEntries.editionId, editionId), isNull(wishlistEntries.acquiredAt));

  getDb().transaction((tx) => {
    if (status === "owned") {
      const has = tx.select({ n: count() }).from(copies).where(ofCover).get()!.n > 0;
      if (!has) {
        const unknown = tx
          .select({ id: copies.id })
          .from(copies)
          .where(and(eq(copies.issueId, issueId), isNull(copies.editionId)))
          .get();
        if (unknown) tx.update(copies).set({ editionId, updatedAt: now }).where(eq(copies.id, unknown.id)).run();
        else tx.insert(copies).values({ issueId, editionId, createdAt: now, updatedAt: now }).run();
      }
      tx.update(wishlistEntries)
        .set({ acquiredAt: now })
        .where(
          and(
            eq(wishlistEntries.issueId, issueId),
            sql`(${wishlistEntries.editionId} = ${editionId} OR ${wishlistEntries.editionId} IS NULL)`,
            isNull(wishlistEntries.acquiredAt)
          )
        )
        .run();
      return;
    }

    tx.delete(copies).where(and(ofCover, noDetails)).run();
    if (tx.select({ n: count() }).from(copies).where(ofCover).get()!.n > 0) throw new CopiesHaveDetailsError();

    if (status === "wanted") {
      tx.insert(wishlistEntries)
        .values({ issueId, editionId, createdAt: now })
        .onConflictDoNothing({
          target: [wishlistEntries.issueId, sql`coalesce(${wishlistEntries.editionId}, 0)`],
          where: sql`${wishlistEntries.acquiredAt} IS NULL`
        })
        .run();
    } else {
      tx.delete(wishlistEntries).where(openWant).run();
    }
  });
}

export type ReadingStatus = { read: boolean; rating: number | null };

export function readReading(issueId: number): ReadingStatus {
  const row = getDb().select().from(readingStatuses).where(eq(readingStatuses.issueId, issueId)).get();
  return { read: row?.read ?? false, rating: row?.rating ?? null };
}

export function writeReading(issueId: number, { read, rating }: ReadingStatus) {
  const updatedAt = new Date();
  getDb()
    .insert(readingStatuses)
    .values({ issueId, read, rating, updatedAt })
    .onConflictDoUpdate({ target: readingStatuses.issueId, set: { read, rating, updatedAt } })
    .run();
}
