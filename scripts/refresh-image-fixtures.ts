import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

import * as cheerio from "cheerio";

import { politeFetcher } from "@/lib/sources/fetcher";
import { imageComicsSource } from "@/lib/sources/image-comics";
import { seriesIndexUrl } from "@/lib/sources/image-comics/series-index";

/**
 * Saves the parts of Image's pages that the reader uses, for offline tests. Run it again when Image changes its pages.
 * `series-index` saves Image's list of every series, and `release:<name>` one release, such as `release:gray-lady-1`.
 */
const keep = [
  ".cell:has(> a.cover-image)",
  ".pagination",
  "h1",
  "p:has(strong:contains('Series:'))",
  ".entry-meta",
  ".entry-cover-image",
  ".variant-covers",
  ".credits",
  "ul.all-series"
];

function trim(html: string) {
  const $ = cheerio.load(html);
  $("svg, script, style, .buy-popup, .button, .credits img").remove();
  $(".credits .role")
    .filter((_, role) => !/^Cover [A-Z]$/i.test($(role).find("h2").text().trim()))
    .remove();
  if ($("h1").length) $(".cell:has(> a.cover-image)").remove();
  const parts = keep.flatMap((selector) =>
    $(selector)
      .toArray()
      .map((element) => $.html(element))
  );
  return `<html><head>${$.html($("title").first())}</head><body>${parts.join("\n")}</body></html>`;
}

const outDir = path.join(process.cwd(), "tests", "fixtures", "image-comics");
const live = politeFetcher({ cacheDir: path.join(process.cwd(), "data", "cache", "image-comics") });

(async () => {
  await mkdir(outDir, { recursive: true });
  for (const slug of process.argv.slice(2)) {
    if (slug === "series-index") {
      const index = { [seriesIndexUrl]: trim(await live(seriesIndexUrl)) };
      await writeFile(
        path.join(outDir, "series-index.json"),
        `${JSON.stringify(index, null, 2)}
`,
        "utf8"
      );
      console.log("Saved the series index");
      continue;
    }
    const pages: Record<string, string> = {};
    const source = imageComicsSource(async (url, options) => (pages[url] = trim(await live(url, options))));
    const release = /^release:(.+)$/.exec(slug)?.[1];
    if (release) await source.readRelease!(release);
    else await source.readSeries(slug);
    await writeFile(path.join(outDir, `${release ?? slug}.json`), `${JSON.stringify(pages, null, 2)}\n`, "utf8");
    console.log(`Saved ${Object.keys(pages).length} pages for ${slug}`);
  }
})();
