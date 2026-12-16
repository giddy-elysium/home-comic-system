import "server-only";

import { eq } from "drizzle-orm";

import { getDb } from "@/db";
import { issues, series } from "@/db/schema";

/** A correction equal to the catalogue's own value, or empty, is cleared, so the catalogue's value shows again. */
const keepIfDifferent = <T extends string | null>(value: T | undefined, catalogue: T) =>
  value === undefined || value === null || value === "" || value === catalogue ? null : value;

export function correctRun(seriesId: number, title: string | null) {
  const db = getDb();
  const row = db.select({ title: series.title }).from(series).where(eq(series.id, seriesId)).get();
  if (!row) return false;
  db.update(series)
    .set({ correctedTitle: keepIfDifferent(title?.trim(), row.title) })
    .where(eq(series.id, seriesId))
    .run();
  return true;
}

export function correctIssue(issueId: number, correction: { title: string | null; releaseDate: string | null }) {
  const db = getDb();
  const row = db.select({ title: issues.title, releaseDate: issues.releaseDate }).from(issues).where(eq(issues.id, issueId)).get();
  if (!row) return false;
  db.update(issues)
    .set({
      correctedTitle: keepIfDifferent(correction.title?.trim(), row.title),
      correctedReleaseDate: keepIfDifferent(correction.releaseDate, row.releaseDate)
    })
    .where(eq(issues.id, issueId))
    .run();
  return true;
}
