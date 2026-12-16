import { FetchError } from "../fetcher";
import type { CatalogueSource, Fetcher, ImportProblem, ImportResult, ReadOptions } from "../types";

import { decodePart, imageComicsOrigin, parseReleaseList, parseReleasePage, type ListEntry } from "./parse";
import { buildRuns, parseHeading, titleCase, type Release } from "./runs";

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

export function releaseSlug(ref: string) {
  const fromUrl = /imagecomics\.com\/comics\/releases\/([^/?#\s]+)/i.exec(ref)?.[1];
  const value = decodePart(fromUrl ?? ref)
    .trim()
    .toLowerCase();
  if (!/^[\p{Ll}\p{N}]+(-[\p{Ll}\p{N}]+)*$/u.test(value)) throw new Error(`“${ref}” isn't an Image Comics release name or address.`);
  return value;
}

export const releaseUrl = (slug: string) => `${imageComicsOrigin}/comics/releases/${slug}`;

const describe = (error: unknown) => (error instanceof Error ? error.message : String(error));

function unreadable(error: unknown, url: string, what: "series" | "release") {
  if (error instanceof FetchError && error.status === 404) return `Image Comics has no ${what} at ${url}.`;
  if (error instanceof FetchError) return `Image Comics couldn't be reached${error.status ? ` (it answered ${error.status})` : ""}. Try again in a minute.`;
  return describe(error);
}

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
        return { runs: [], problems: [{ url, message: unreadable(error, url, "series") }] };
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
    },

    async readRelease(ref, { onProgress, signal }: ReadOptions = {}) {
      const slug = releaseSlug(ref);
      const url = releaseUrl(slug);
      onProgress?.({ done: 0, total: 1 });

      let page;
      try {
        page = parseReleasePage(await fetchPage(url, { maxAgeMs: releaseMaxAgeMs }));
      } catch (error) {
        return { runs: [], problems: [{ url, message: unreadable(error, url, "release") }] };
      }
      signal?.throwIfAborted();
      onProgress?.({ done: 1, total: 1 });

      if (page.seriesUrl) return { runs: [], problems: [], seriesRef: seriesSlug(page.seriesUrl) };
      if (!page.heading) return { runs: [], problems: [{ url, message: `${url} isn't a comic's page on Image Comics.` }] };

      const release: Release = { url, heading: page.heading, releaseDate: page.releaseDate, coverUrl: page.coverUrl, variants: page.variants };
      return buildRuns({ seriesName: titleCase(parseHeading(page.heading)?.runTitle || page.heading), seriesUrl: url, releases: [release] });
    }
  };
}
