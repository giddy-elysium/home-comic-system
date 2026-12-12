import { seedCatalogue, seedRun, type SeedRun } from "@/db/seed";
import type { Db } from "@/db";
import { issueName } from "@/lib/issue-name";

import { isPortraitCover } from "./image-comics/parse";
import { normaliseTitle } from "./image-comics/runs";

import type { ImportProblem } from "./types";

type Existing = { key: string; title: string; sourceUrl: string | null };

/** An issue already stored, in the database or a seed file. */
export type StoredIssue = { key: string; label: string; kind: string; issueUrl: string | null; releaseDate: string | null };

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

/**
 * Matches a refreshed run's issues to the ones already stored, so each keeps its id and your copies stay with it.
 * An issue is matched by its key and by its address. When those point at two different stored issues it is left out
 * and listed for review. A missing release date or a cover that isn't a portrait keeps the stored value.
 */
export function reconcileRun(run: SeedRun, stored: StoredIssue[], problems: ImportProblem[]): SeedRun {
  const name = (issue: { label: string; kind: string }) => `${run.title} ${issueName(issue)}`;
  const issues = run.issues.flatMap((issue) => {
    const byKey = stored.find((candidate) => candidate.key === issue.key);
    const byUrl = issue.issueUrl ? stored.find((candidate) => candidate.issueUrl === issue.issueUrl) : undefined;
    const url = issue.issueUrl ?? run.sourceUrl ?? run.key;

    if (byKey && byUrl && byKey !== byUrl) {
      problems.push({
        url,
        message: `${name(issue)} could be ${issueName(byKey)} or ${issueName(byUrl)}, which are both stored, so neither was changed. Check them, then refresh again.`
      });
      return [];
    }
    const match = byKey ?? byUrl;
    const matched = match && match.key !== issue.key ? { ...issue, key: match.key } : issue;

    if (!issue.releaseDate && match?.releaseDate) {
      problems.push({ url, message: `${name(issue)} has no release date in this refresh, so the stored date was kept.` });
    }

    const editions = matched.editions.map((edition) => {
      if (!edition.imageUrl || isPortraitCover(edition.imageUrl)) return edition;
      problems.push({ url, message: `${name(issue)} ${edition.name} isn't a portrait cover image, so the stored cover was kept.` });
      return { ...edition, imageUrl: undefined, imageWidth: undefined, imageHeight: undefined };
    });
    return [{ ...matched, editions }];
  });
  return { ...run, issues };
}

function storedIssues(db: Db, seriesKey: string): StoredIssue[] {
  return db.$client
    .prepare(
      `SELECT i.key, i.label, i.kind, i.source_url AS issueUrl, i.release_date AS releaseDate
       FROM issues i JOIN series s ON s.id = i.series_id WHERE s.key = ?`
    )
    .all(seriesKey) as StoredIssue[];
}

/**
 * Checks each run against what's stored, then writes the ones that pass in one transaction, so a refresh that fails
 * part-way leaves the catalogue as it was. Copies, the wishlist, reading and your corrections are never touched.
 */
export function importRuns(db: Db, runs: SeedRun[]) {
  const existing = db.$client.prepare("SELECT key, title, source_url AS sourceUrl FROM series").all() as Existing[];
  const problems: ImportProblem[] = [];
  const rejected: ImportProblem[] = [];
  const valid = keepExistingKeys(runs, existing)
    .map((run) => reconcileRun(run, storedIssues(db, run.key), problems))
    .filter((run) => {
      const checked = seedRun.safeParse(run);
      if (!checked.success) rejected.push({ url: run.sourceUrl ?? run.key, message: `${run.title} was left unchanged: ${checked.error.issues[0]?.message}` });
      return checked.success;
    });

  seedCatalogue(db, valid);
  return { written: valid, problems: [...rejected, ...problems], rejected };
}

/**
 * A seed file refreshed from its source. The file is the stored copy: its key and title are kept, issues the refresh
 * leaves out stay, and a date or cover the refresh lacks is carried over. Returns null when the result fails its checks.
 */
export function refreshSeedRun(current: SeedRun, fresh: SeedRun, problems: ImportProblem[]): SeedRun | null {
  const stored: StoredIssue[] = current.issues.map((issue) => ({
    key: issue.key,
    label: issue.label,
    kind: issue.kind,
    issueUrl: issue.issueUrl ?? null,
    releaseDate: issue.releaseDate || null
  }));
  // Image doesn't say when an open-ended series has finished, so a known end year is kept.
  const reconciled = reconcileRun({ ...fresh, key: current.key, title: current.title, endYear: fresh.endYear ?? current.endYear ?? null }, stored, problems);

  const refreshed = reconciled.issues.map((issue) => {
    const old = current.issues.find((candidate) => candidate.key === issue.key);
    if (!old) return issue;
    return {
      ...issue,
      releaseDate: issue.releaseDate || old.releaseDate || "",
      editions: issue.editions.map((edition) => {
        const before = old.editions.find((candidate) => candidate.key === edition.key);
        return edition.imageUrl || !before?.imageUrl
          ? edition
          : { ...edition, imageUrl: before.imageUrl, imageWidth: before.imageWidth, imageHeight: before.imageHeight };
      })
    };
  });
  const kept = current.issues.filter((old) => !refreshed.some((issue) => issue.key === old.key));
  const run = { ...reconciled, issues: [...refreshed, ...kept] };

  const checked = seedRun.safeParse(run);
  if (!checked.success) {
    problems.push({ url: current.sourceUrl ?? current.key, message: `${current.title} was left as it was: ${checked.error.issues[0]?.message}` });
    return null;
  }
  return run;
}
