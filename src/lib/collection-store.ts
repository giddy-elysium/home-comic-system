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
