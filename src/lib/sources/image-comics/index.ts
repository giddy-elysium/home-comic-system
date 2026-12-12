import { FetchError } from "../fetcher";
import type { CatalogueSource, Fetcher, ImportProblem, ImportResult, ReadOptions } from "../types";

import { decodePart, imageComicsOrigin, parseReleaseList, parseReleasePage, type ListEntry } from "./parse";
import { buildRuns, titleCase, type Release } from "./runs";

const listMaxAgeMs = 12 * 60 * 60 * 1000;
const releaseMaxAgeMs = 30 * 24 * 60 * 60 * 1000;

export function seriesSlug(ref: string) {
  const fromUrl = /imagecomics\.com\/comics\/(?:list\/)?series\/([^/?#\s]+)/i.exec(ref)?.[1];
  const value = decodePart(fromUrl ?? ref)
    .trim()
    .toLowerCase();
  if (!/^[\p{Ll}\p{N}]+(-[\p{Ll}\p{N}]+)*$/u.test(value)) throw new Error(`“${ref}” isn't an Image Comics series name or address.`);
  return value;
}

export const seriesUrl = (slug: string) => `${imageComicsOrigin}/comics/series/${slug}`;

const describe = (error: unknown) => (error instanceof Error ? error.message : String(error));

export function imageComicsSource(fetchPage: Fetcher): CatalogueSource {
  async function readList(url: string, signal?: AbortSignal) {
    const entries: ListEntry[] = [];
    let seriesName: string | null = null;
    const seen = new Set<string>();
    for (let next: string | null = url; next && !seen.has(next);) {
      signal?.throwIfAborted();
      seen.add(next);
      const page = parseReleaseList(await fetchPage(next, { maxAgeMs: listMaxAgeMs }));
      seriesName ??= page.seriesName;
      entries.push(...page.entries);
      next = page.nextUrl;
    }
    return { seriesName, entries };
  }

  return {
    name: "Image Comics",

    async readSeries(ref, { onProgress, signal }: ReadOptions = {}): Promise<ImportResult> {
      const slug = seriesSlug(ref);
      const url = seriesUrl(slug);
      const problems: ImportProblem[] = [];

      onProgress?.({ done: 0, total: null });
      let lists;
      try {
        lists = await Promise.all([
          readList(`${imageComicsOrigin}/comics/list/series/${slug}/releases`, signal),
          readList(`${imageComicsOrigin}/comics/list/series/${slug}/collected-editions`, signal)
        ]);
      } catch (error) {
        if (signal?.aborted) throw error;
        const missing = error instanceof FetchError && error.status === 404;
        const message = missing
          ? `Image Comics has no series at ${url}.`
          : error instanceof FetchError
            ? `Image Comics couldn't be reached${error.status ? ` (it answered ${error.status})` : ""}. Try again in a minute.`
            : describe(error);
        return { runs: [], problems: [{ url, message }] };
      }

      const entries = [...new Map([...lists[0].entries, ...lists[1].entries].map((entry) => [entry.url, entry])).values()];
      if (entries.length === 0) return { runs: [], problems: [{ url, message: `Image Comics lists no releases for ${url}.` }] };

      const failed = new Set<string>();
      const releases: Release[] = [];
      for (const [index, entry] of entries.entries()) {
        signal?.throwIfAborted();
        onProgress?.({ done: index, total: entries.length });
        try {
          const page = parseReleasePage(await fetchPage(entry.url, { maxAgeMs: releaseMaxAgeMs }));
          releases.push({
            url: entry.url,
            heading: page.heading || entry.heading,
            releaseDate: page.releaseDate ?? entry.releaseDate,
            coverUrl: page.coverUrl ?? entry.coverUrl,
            variants: page.variants
          });
        } catch (error) {
          failed.add(entry.url);
          problems.push({ url: entry.url, message: `Couldn't read this release: ${describe(error)}` });
          releases.push({ ...entry, variants: [] });
        }
      }

      onProgress?.({ done: entries.length, total: entries.length });
      const seriesName = titleCase(lists[0].seriesName ?? lists[1].seriesName ?? slug.replace(/-/g, " ").toUpperCase());
      const built = buildRuns({ seriesName, seriesUrl: url, releases });
      problems.push(...built.problems);

      const runs = built.runs.filter((run) => {
        const broken = run.issues.some((issue) => issue.issueUrl && failed.has(issue.issueUrl));
        if (broken) problems.push({ url, message: `${run.title} was left unchanged because one of its releases couldn't be read.` });
        return !broken;
      });

      return { runs, problems };
    }
  };
}
