import type { PreviewRun } from "@/lib/api/contracts";
import { runHref, type CatalogSeries } from "@/lib/catalog";

import { normaliseTitle } from "./image-comics/runs";
import type { ImportResult } from "./types";

/** What a preview shows of each run, and whether it's already in the catalogue, matched the way a refresh matches it. */
export function previewRuns({ runs }: ImportResult, catalogue: CatalogSeries[]): PreviewRun[] {
  return runs.map((run) => {
    const existing = catalogue.find((entry) => entry.sourceUrl === run.sourceUrl && normaliseTitle(entry.title) === normaliseTitle(run.title));
    return {
      key: run.key,
      title: run.title,
      startYear: run.startYear,
      endYear: run.endYear ?? null,
      catalogueHref: existing ? runHref(existing) : null,
      issues: run.issues.map((issue) => {
        const main = issue.editions.find((edition) => edition.default) ?? issue.editions[0];
        return {
          key: issue.key,
          label: issue.label,
          kind: issue.kind,
          title: issue.title,
          releaseDate: issue.releaseDate || null,
          imageUrl: main?.imageUrl ?? "",
          variants: issue.editions.length - 1
        };
      })
    };
  });
}
