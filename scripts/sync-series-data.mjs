import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import * as cheerio from "cheerio";

const outputDir = path.join(process.cwd(), "src", "db", "seed", "catalog");

async function fetchText(url) {
  const response = await fetch(url, {
    headers: {
      "User-Agent": "Mozilla/5.0 (compatible; ComicCollectionPortal/0.3; +https://localhost)"
    }
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch ${url}: ${response.status}`);
  }

  return response.text();
}

function absoluteImageUrl(url) {
  return url.startsWith("http") ? url : `https://imagecomics.com${url}`;
}

function parseImageIssuePage(html, issueUrl) {
  const $ = cheerio.load(html);
  const title = $('meta[property="og:title"]').attr("content")?.trim() ?? "";
  const imageUrl = $('meta[property="og:image"]').attr("content")?.trim() ?? "";
  const publishedText =
    $(".entry-meta p")
      .text()
      .match(/Published:\s*([A-Za-z]+\s+\d{1,2},\s+\d{4})/)?.[1] ?? "";
  const issueNumber = Number.parseInt(title.match(/#(\d+)/)?.[1] ?? "", 10);

  if (!title || !imageUrl || Number.isNaN(issueNumber)) {
    throw new Error(`Could not parse image issue page: ${issueUrl}`);
  }

  return {
    key: String(issueNumber),
    label: String(issueNumber),
    kind: "main",
    sortKey: issueNumber,
    title,
    releaseDate: publishedText,
    issueUrl,
    editions: [{ key: "a", name: "Cover A", default: true, imageUrl: absoluteImageUrl(imageUrl) }]
  };
}

function mergeIssues(existing, fetched) {
  const byKey = new Map(existing.map((issue) => [issue.key, issue]));

  for (const issue of fetched) {
    const current = byKey.get(issue.key);
    byKey.set(
      issue.key,
      current
        ? {
            ...current,
            title: issue.title,
            releaseDate: issue.releaseDate,
            issueUrl: issue.issueUrl,
            editions: mergeEditions(current.editions, issue.editions)
          }
        : issue
    );
  }

  return [...byKey.values()].sort((left, right) => left.sortKey - right.sortKey);
}

function mergeEditions(existing, fetched) {
  return existing.map((edition) => (edition.default ? { ...edition, imageUrl: fetched[0].imageUrl } : edition));
}

async function syncAManAmongYe() {
  const html = await fetchText("https://imagecomics.com/comics/series/a-man-among-ye");
  const $ = cheerio.load(html);
  const releaseUrls = [
    ...new Set(
      $('a[href*="/comics/releases/a-man-among-ye-"]')
        .map((_, element) => $(element).attr("href"))
        .get()
        .filter(Boolean)
        .map((href) => absoluteImageUrl(href))
        .filter((href) => !href.includes("-tp"))
    )
  ];

  const issues = [];

  for (const releaseUrl of releaseUrls) {
    const releaseHtml = await fetchText(releaseUrl);
    issues.push(parseImageIssuePage(releaseHtml, releaseUrl));
  }

  return { fileName: "a-man-among-ye-2020.json", issues };
}

async function main() {
  const datasets = [await syncAManAmongYe()];

  for (const dataset of datasets) {
    const targetFile = path.join(outputDir, dataset.fileName);
    const run = JSON.parse(await readFile(targetFile, "utf8"));
    run.issues = mergeIssues(run.issues, dataset.issues);
    await writeFile(targetFile, `${JSON.stringify(run, null, 2)}\n`, "utf8");
    console.log(`Wrote ${dataset.fileName} with ${run.issues.length} issues.`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
