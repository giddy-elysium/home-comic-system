import "server-only";

import { eq } from "drizzle-orm";

import type { CollectionState, IssueStatus } from "@/lib/collection";
import { getDb } from "@/db";
import { issueStatuses } from "@/db/schema";

export function readCollection(): CollectionState {
  const state: CollectionState = {};
  for (const row of getDb().select().from(issueStatuses).all()) {
    state[row.issueId] = row.status;
  }
  return state;
}

export function writeIssueStatus(issueId: number, status: IssueStatus | null) {
  const db = getDb();

  if (!status) {
    db.delete(issueStatuses).where(eq(issueStatuses.issueId, issueId)).run();
    return;
  }

  const updatedAt = new Date();
  db.insert(issueStatuses).values({ issueId, status, updatedAt }).onConflictDoUpdate({ target: issueStatuses.issueId, set: { status, updatedAt } }).run();
}
