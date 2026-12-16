import * as cheerio from "cheerio";

import { normaliseSearchText } from "@/lib/search";

import type { Fetcher } from "../types";

import { decodePart, imageComicsOrigin } from "./parse";
import { titleCase } from "./runs";

export const seriesIndexUrl = `${imageComicsOrigin}/comics/series`;

const indexMaxAgeMs = 24 * 60 * 60 * 1000;

export type IndexEntry = { slug: string; name: string; url: string };

export function parseSeriesIndex(html: string): IndexEntry[] {
  const $ = cheerio.load(html);
  const entries = new Map<string, IndexEntry>();
  $("ul.all-series a").each((_, element) => {
    const href = $(element).attr("href") ?? "";
    const segment = /\/comics\/series\/([^/?#]+)\/?$/.exec(href)?.[1];
    const slug = segment ? decodePart(segment).toLowerCase() : undefined;
    const name = titleCase($(element).text().replace(/\s+/g, " ").trim());
    if (slug && name && !entries.has(slug)) entries.set(slug, { slug, name, url: `${seriesIndexUrl}/${segment}` });
  });
  return [...entries.values()];
}

/** Image's list of every series, on one page. Kept for a day. */
export async function readSeriesIndex(fetchPage: Fetcher) {
  return parseSeriesIndex(await fetchPage(seriesIndexUrl, { maxAgeMs: indexMaxAgeMs }));
}

/** Every word of the query must appear in the name. An exact name comes first, then names that start with the query. */
export function searchSeriesIndex(query: string, entries: IndexEntry[], limit = 12) {
  const wanted = normaliseSearchText(query);
  const words = wanted.split(" ").filter(Boolean);
  if (words.length === 0) return [];

  const rank = (name: string) => (name === wanted ? 0 : name.startsWith(wanted) ? 1 : 2);
  return entries
    .map((entry) => ({ entry, name: normaliseSearchText(entry.name) }))
    .filter(({ name }) => words.every((word) => name.split(" ").some((part) => part.startsWith(word))))
    .sort((a, b) => rank(a.name) - rank(b.name) || a.name.localeCompare(b.name))
    .slice(0, limit)
    .map(({ entry }) => entry);
}
