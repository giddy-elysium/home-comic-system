import "server-only";

import { and, eq } from "drizzle-orm";

import type { CollectionState, IssueStatus, IssueStatusEntry } from "@/lib/collection";
import { getDb } from "@/db";
import { issueStatuses } from "@/db/schema";

export function readCollection(): CollectionState {
  const state: CollectionState = {};

  for (const row of getDb().select().from(issueStatuses).all()) {
    state[row.seriesId] ??= {};
    state[row.seriesId][row.issueNumber] = row.status;
  }

  return state;
}

export function writeIssueStatus(seriesId: string, issueNumber: number, status: IssueStatus | null) {
  const db = getDb();

  if (!status) {
    db.delete(issueStatuses)
      .where(and(eq(issueStatuses.seriesId, seriesId), eq(issueStatuses.issueNumber, issueNumber)))
      .run();
    return;
  }

  const updatedAt = new Date();
  db.insert(issueStatuses)
    .values({ seriesId, issueNumber, status, updatedAt })
    .onConflictDoUpdate({
      target: [issueStatuses.seriesId, issueStatuses.issueNumber],
      set: { status, updatedAt }
    })
    .run();
}

export function importIssueStatuses(entries: IssueStatusEntry[]) {
  return getDb().transaction((tx) => {
    let inserted = 0;
    for (const entry of entries) {
      inserted += tx.insert(issueStatuses).values(entry).onConflictDoNothing().run().changes;
    }
    return { inserted, skipped: entries.length - inserted };
  });
}
