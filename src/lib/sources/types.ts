import type { SeedRun } from "@/db/seed";

export type ImportProblem = { url: string; message: string };

export type ImportResult = { runs: SeedRun[]; problems: ImportProblem[] };

/** Where catalogue data comes from. Image Comics now; Metron for other publishers later (#25). */
export interface CatalogueSource {
  readonly name: string;
  /** Reads one series, given its address or the source's own name for it, as runs ready for the catalogue. */
  readSeries(ref: string): Promise<ImportResult>;
}

export type Fetcher = (url: string, options?: { maxAgeMs?: number }) => Promise<string>;
