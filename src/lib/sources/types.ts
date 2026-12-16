import type { SeedRun } from "@/db/seed";

export type ImportProblem = { url: string; message: string };

export type ImportResult = { runs: SeedRun[]; problems: ImportProblem[] };

export type ReadProgress = { done: number; total: number | null };

export type ReadOptions = {
  /** Called before each page of the series is read. `total` is null until the release lists are read. */
  onProgress?: (progress: ReadProgress) => void;
  /** Stops reading between pages. */
  signal?: AbortSignal;
};

/** Where catalogue data comes from. Image Comics now; Metron for other publishers later (#25). */
export interface CatalogueSource {
  readonly name: string;
  /** Reads one series, given its address or the source's own name for it, as runs ready for the catalogue. */
  readSeries(ref: string, options?: ReadOptions): Promise<ImportResult>;
  /**
   * Reads one release. A release with no series becomes a run of its own. One that belongs to a series reads
   * nothing more, and gives the series' name in `seriesRef` instead.
   */
  readRelease?(ref: string, options?: ReadOptions): Promise<ImportResult & { seriesRef?: string }>;
}

export type Fetcher = (url: string, options?: { maxAgeMs?: number }) => Promise<string>;
