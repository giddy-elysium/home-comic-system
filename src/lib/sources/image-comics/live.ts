import "server-only";

import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import { FetchError, politeFetcher } from "../fetcher";
import type { Fetcher } from "../types";

import { imageComicsSource } from ".";

/** Reads saved pages instead of Image's site: the JSON files `scripts/refresh-image-fixtures.ts` writes. */
export function fixtureFetcher(dir: string): Fetcher {
  const pages: Record<string, string> = Object.assign(
    {},
    ...readdirSync(dir)
      .filter((file) => file.endsWith(".json"))
      .map((file) => JSON.parse(readFileSync(path.join(dir, file), "utf8")) as Record<string, string>)
  );
  return async (url) => {
    const html = pages[url];
    if (html === undefined) throw new FetchError(url, 404);
    return html;
  };
}

const globalForImage = globalThis as unknown as { imageComicsFetcher?: Fetcher };

/** One fetcher for the whole app, so every page and action shares the one-request-a-second limit. */
export function imageComicsFetcher(): Fetcher {
  const fixtures = process.env.IMAGE_COMICS_FIXTURES;
  globalForImage.imageComicsFetcher ??= fixtures
    ? fixtureFetcher(path.resolve(/* turbopackIgnore: true */ process.cwd(), fixtures))
    : politeFetcher({ cacheDir: path.join(/* turbopackIgnore: true */ process.cwd(), "data", "cache", "image-comics") });
  return globalForImage.imageComicsFetcher;
}

export const liveImageComics = () => imageComicsSource(imageComicsFetcher());
