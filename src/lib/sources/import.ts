import { seedCatalogue, seedRun, type SeedRun } from "@/db/seed";
import type { Db } from "@/db";

import { normaliseTitle } from "./image-comics/runs";

import type { ImportProblem } from "./types";

type Existing = { key: string; title: string; sourceUrl: string | null };

/**
 * A run read again keeps the key it already has, matched by its source address and title,
 * so a newly found earlier issue that moves the start year doesn't make a second run.
 */
export function keepExistingKeys(runs: SeedRun[], existing: Existing[]): SeedRun[] {
  return runs.map((run) => {
    const match = existing.find((row) => row.sourceUrl === run.sourceUrl && normaliseTitle(row.title) === normaliseTitle(run.title));
    return match ? { ...run, key: match.key } : run;
  });
}

/** Checks each run, then writes the ones that pass in one transaction. Copies, wishlist entries and reading are never touched. */
export function importRuns(db: Db, runs: SeedRun[]) {
  const existing = db.$client.prepare("SELECT key, title, source_url AS sourceUrl FROM series").all() as Existing[];
  const problems: ImportProblem[] = [];
  const valid = keepExistingKeys(runs, existing).filter((run) => {
    const checked = seedRun.safeParse(run);
    if (!checked.success) problems.push({ url: run.sourceUrl ?? run.key, message: `${run.title} was left unchanged: ${checked.error.issues[0]?.message}` });
    return checked.success;
  });

  seedCatalogue(db, valid);
  return { written: valid, problems };
}
