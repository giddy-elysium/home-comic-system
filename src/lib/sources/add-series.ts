import { and, count, eq, isNull } from "drizzle-orm";

import type { Db } from "@/db";
import { copies, editions, issues, series, wishlistEntries } from "@/db/schema";
import type { SeedRun } from "@/db/seed";

import { normaliseTitle } from "./image-comics/runs";
import { importRuns } from "./import";
import type { CatalogueSource } from "./types";

export type RunChoice = {
  /** The run's key as the source read it. */
  key: string;
  /** Keys of the issues you own in this run. */
  owned: string[];
};

export class AddSeriesError extends Error {}

/**
 * Saves the runs and marks the issues you own, all or nothing. An owned issue gets a copy of its main cover, unless it
 * already has a copy, so adding a series again never adds a second one.
 */
export function saveRuns(db: Db, runs: SeedRun[], owned: Map<string, string[]>) {
  const now = new Date();
  return db.transaction((tx) => {
    const { written, problems } = importRuns(db, runs);
    if (problems.length > 0) throw new AddSeriesError(`Nothing was saved. ${problems.map((problem) => problem.message).join(" ")}`);

    for (const run of written) {
      const keys = owned.get(normaliseTitle(run.title)) ?? [];
      if (keys.length === 0) continue;
      const seriesId = tx.select({ id: series.id }).from(series).where(eq(series.key, run.key)).get()!.id;

      for (const issueKey of keys) {
        const issue = tx
          .select({ id: issues.id })
          .from(issues)
          .where(and(eq(issues.seriesId, seriesId), eq(issues.key, issueKey)))
          .get();
        if (!issue) continue;
        if (tx.select({ n: count() }).from(copies).where(eq(copies.issueId, issue.id)).get()!.n > 0) continue;

        const main = tx
          .select({ id: editions.id })
          .from(editions)
          .where(and(eq(editions.issueId, issue.id), eq(editions.isDefault, true)))
          .get();
        tx.insert(copies)
          .values({ issueId: issue.id, editionId: main?.id ?? null, createdAt: now, updatedAt: now })
          .run();
        tx.update(wishlistEntries)
          .set({ acquiredAt: now })
          .where(and(eq(wishlistEntries.issueId, issue.id), isNull(wishlistEntries.acquiredAt)))
          .run();
      }
    }
    return written;
  });
}

/** Reads the series again (its pages are cached from the preview), then saves the runs you chose. */
export async function addSeries(db: Db, source: CatalogueSource, ref: string, choices: RunChoice[]) {
  const result = await source.readSeries(ref);
  const chosen = choices.map((choice) => {
    const run = result.runs.find((candidate) => candidate.key === choice.key);
    if (!run) {
      const reason = result.problems[0]?.message ?? "It wasn't found when the series was read again.";
      throw new AddSeriesError(`Nothing was saved. ${reason}`);
    }
    return { run, owned: choice.owned };
  });
  if (chosen.length === 0) throw new AddSeriesError("Choose at least one run to add.");

  return saveRuns(
    db,
    chosen.map(({ run }) => run),
    new Map(chosen.map(({ run, owned }) => [normaliseTitle(run.title), owned]))
  );
}
