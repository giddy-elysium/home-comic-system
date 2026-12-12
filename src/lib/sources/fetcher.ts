import { createHash } from "node:crypto";
import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";

import type { Fetcher } from "./types";

export const userAgent = "HomeComicSystem/0.7 (personal comic collection catalogue; one request a second)";

export class FetchError extends Error {
  constructor(
    readonly url: string,
    readonly status: number
  ) {
    super(status ? `${url} answered ${status}.` : `${url} couldn't be reached.`);
  }
}

type Options = {
  cacheDir: string;
  /** The shortest gap between two requests to the site. */
  intervalMs?: number;
  defaultMaxAgeMs?: number;
  fetch?: typeof fetch;
  now?: () => number;
  wait?: (ms: number) => Promise<void>;
};

const day = 24 * 60 * 60 * 1000;

/** Fetches pages one at a time, no faster than one a second, and keeps each in a file cache. */
export function politeFetcher({
  cacheDir,
  intervalMs = 1000,
  defaultMaxAgeMs = day,
  fetch: get = fetch,
  now = Date.now,
  wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
}: Options): Fetcher {
  let last = -Infinity;
  let queue = Promise.resolve();

  const cacheFile = (url: string) => path.join(cacheDir, `${createHash("sha256").update(url).digest("hex").slice(0, 32)}.html`);

  async function download(url: string) {
    const gap = last + intervalMs - now();
    if (gap > 0) await wait(gap);
    last = now();
    let response: Response;
    try {
      response = await get(url, { headers: { "User-Agent": userAgent, Accept: "text/html" } });
    } catch {
      throw new FetchError(url, 0);
    }
    if (!response.ok) throw new FetchError(url, response.status);
    return response.text();
  }

  return async (url, { maxAgeMs = defaultMaxAgeMs } = {}) => {
    const file = cacheFile(url);
    const cached = await stat(file).catch(() => null);
    if (cached && now() - cached.mtimeMs < maxAgeMs) return readFile(file, "utf8");

    const run = queue.then(() => download(url));
    queue = run.then(
      () => undefined,
      () => undefined
    );
    const html = await run;
    await mkdir(cacheDir, { recursive: true });
    await writeFile(file, html, "utf8");
    return html;
  };
}
