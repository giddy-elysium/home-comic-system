import { mkdir, writeFile } from "node:fs/promises";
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
    issueNumber,
    title,
    releaseDate: publishedText,
    imageUrl: absoluteImageUrl(imageUrl),
    issueUrl
  };
}

function dedupeAndSortIssues(issues) {
  const byNumber = new Map();

  for (const issue of issues) {
    byNumber.set(issue.issueNumber, issue);
  }

  return [...byNumber.values()].sort((left, right) => left.issueNumber - right.issueNumber);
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

  return {
    fileName: "a-man-among-ye.json",
    issues: dedupeAndSortIssues(issues)
  };
}

async function main() {
  await mkdir(outputDir, { recursive: true });

  const datasets = [await syncAManAmongYe()];

  for (const dataset of datasets) {
    const targetFile = path.join(outputDir, dataset.fileName);
    await writeFile(targetFile, `${JSON.stringify(dataset.issues, null, 2)}\n`, "utf8");
    console.log(`Wrote ${dataset.fileName} with ${dataset.issues.length} issues.`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
