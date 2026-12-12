import type { CatalogIssue, CatalogSeries } from "./catalog";
import type { CollectionState } from "./collection";

export type RunStats = {
  /** Main-run issues out so far: the ones you could own today. */
  released: number;
  owned: number;
  /** Released main-run issues you don't own, including the ones you want. */
  missing: number;
  wanted: number;
  /** Main-run issues announced but not out yet. */
  upcoming: number;
  /** One-shots, specials, annuals and collected editions you own. */
  extrasOwned: number;
  complete: boolean;
};

export const today = () => new Date().toISOString().slice(0, 10);

export const isReleased = (issue: Pick<CatalogIssue, "releaseDate">, on = today()) => !issue.releaseDate || issue.releaseDate <= on;

export function runStats(series: Pick<CatalogSeries, "issues">, collection: CollectionState, on = today()): RunStats {
  // A run that is only a one-shot (Gehenna in Tokyo) is counted by what it has.
  const mainRun = series.issues.filter((issue) => issue.kind === "main");
  const core = mainRun.length ? mainRun : series.issues.filter((issue) => issue.kind !== "collected");
  const released = core.filter((issue) => isReleased(issue, on));
  const owned = core.filter((issue) => collection[issue.id] === "owned").length;
  const releasedOwned = released.filter((issue) => collection[issue.id] === "owned").length;

  return {
    released: released.length,
    owned,
    missing: released.length - releasedOwned,
    wanted: series.issues.filter((issue) => collection[issue.id] === "wanted").length,
    upcoming: core.length - released.length,
    extrasOwned: series.issues.filter((issue) => !core.includes(issue) && collection[issue.id] === "owned").length,
    complete: released.length > 0 && releasedOwned === released.length
  };
}

/** The cover that stands for a run: the first main issue with one, else any issue with one. */
export function runCover(series: Pick<CatalogSeries, "issues">) {
  const withCover = series.issues.filter((issue) => issue.imageUrl);
  return (withCover.find((issue) => issue.kind === "main") ?? withCover[0])?.imageUrl ?? null;
}
