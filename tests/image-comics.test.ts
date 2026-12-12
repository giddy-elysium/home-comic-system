import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";

import { tempDatabase } from "./helpers";
import { getDb } from "@/db";
import { FetchError, politeFetcher, userAgent } from "@/lib/sources/fetcher";
import { imageComicsSource, seriesSlug } from "@/lib/sources/image-comics";
import { isPortraitCover, parseDate } from "@/lib/sources/image-comics/parse";
import { parseHeading, titleCase } from "@/lib/sources/image-comics/runs";
import { importRuns } from "@/lib/sources/import";
import { writeIssueStatus } from "@/lib/collection-store";
import { findIssue } from "@/lib/catalog";
import type { Fetcher } from "@/lib/sources/types";

const fixtureDir = path.join(__dirname, "fixtures", "image-comics");
const pages: Record<string, string> = Object.assign(
  {},
  ...readdirSync(fixtureDir).map((file) => JSON.parse(readFileSync(path.join(fixtureDir, file), "utf8")) as Record<string, string>)
);

function fixtureFetcher(broken: string[] = []): Fetcher {
  return async (url) => {
    if (broken.some((part) => url.includes(part))) throw new FetchError(url, 500);
    const html = pages[url];
    if (html === undefined) throw new FetchError(url, 404);
    return html;
  };
}

const read = (slug: string, broken?: string[]) => imageComicsSource(fixtureFetcher(broken)).readSeries(slug);

const labels = (run: { issues: { label: string; kind: string }[] }, kind?: string) =>
  run.issues.filter((issue) => !kind || issue.kind === kind).map((issue) => issue.label);

test("headings give the run, kind and label, however Image spells them", () => {
  const cases: [string, Partial<ReturnType<typeof parseHeading>>][] = [
    ["FINAL BOSS #10", { runTitle: "FINAL BOSS", kind: "main", label: "10", number: 10 }],
    ["M.A.S.K. # 5", { runTitle: "M.A.S.K.", kind: "main", label: "5" }],
    ["MASK #6", { runTitle: "MASK", kind: "main", label: "6" }],
    ["ROYALS #4 (OF 6) (MR)", { runTitle: "ROYALS", kind: "main", label: "4", of: 6 }],
    ["FINAL BOSS #1 BLACK WHITE AND BLOOD REPRINT", { runTitle: "FINAL BOSS", kind: "special", label: "1 Black White and Blood Reprint" }],
    ["GEHENNA IN TOKYO (ONE-SHOT)", { runTitle: "GEHENNA IN TOKYO", kind: "one-shot" }],
    ["Gray Lady (ONE SHOT)", { runTitle: "Gray Lady", kind: "one-shot" }],
    ["FINAL BOSS, VOL. 2 TP", { runTitle: "FINAL BOSS", kind: "collected", label: "Vol. 2 TP", number: 2 }],
    ["ROYALS HC VOL 1", { runTitle: "ROYALS", kind: "collected", label: "Vol. 1 HC" }],
    ["TIGRESS ISLAND TP EPHK CVR (MR)", { runTitle: "TIGRESS ISLAND", kind: "collected", label: "TP" }],
    ["SAGA ANNUAL #1", { runTitle: "SAGA", kind: "annual", label: "Annual 1" }]
  ];
  for (const [heading, expected] of cases) assert.partialDeepStrictEqual(parseHeading(heading), expected, heading);
  assert.equal(parseHeading("A POSTER"), null);
});

test("titles in capitals are title-cased, and mixed case is left alone", () => {
  assert.equal(titleCase("GEHENNA: LUST FOR CONQUEST"), "Gehenna: Lust for Conquest");
  assert.equal(titleCase("M.A.S.K. ORIGINS"), "M.A.S.K. Origins");
  assert.equal(titleCase("D'ORC"), "D'Orc");
  assert.equal(titleCase("Gehenna Naked Aggression"), "Gehenna Naked Aggression");
});

test("dates in Image's short and long forms become ISO dates", () => {
  assert.equal(parseDate("Sep 30, 2026"), "2026-09-30");
  assert.equal(parseDate("September 30, 2026"), "2026-09-30");
  assert.equal(parseDate("Feb 30, 2026"), null);
  assert.equal(parseDate("soon"), null);
});

test("social-media cards are not covers", () => {
  assert.equal(isPortraitCover("https://imagecomics.com/files/releases/_1200x630_fit_center-center_82_none/a.jpg"), false);
  assert.equal(isPortraitCover("https://cdn.imagecomics.com/assets/i/releases/1/final-boss-9_77f5210b39.jpg"), true);
  assert.equal(isPortraitCover(null), false);
});

test("a series is named by its slug or its address", () => {
  assert.equal(seriesSlug("final-boss"), "final-boss");
  assert.equal(seriesSlug("https://imagecomics.com/comics/series/m-a-s-k"), "m-a-s-k");
  assert.equal(seriesSlug("https://imagecomics.com/comics/list/series/royals/releases"), "royals");
  assert.throws(() => seriesSlug("Final Boss!"), /isn't an Image Comics series/);
});

test("Final Boss reads every issue, the one-shot, the reprint and both trades", async () => {
  const { runs, problems } = await read("final-boss");
  assert.deepEqual(problems, []);
  assert.equal(runs.length, 1);
  const [run] = runs;
  assert.equal(run.title, "Final Boss");
  assert.equal(run.key, "final-boss-2025");
  assert.equal(run.endYear, null);
  assert.deepEqual(
    labels(run, "main")
      .map(Number)
      .sort((a, b) => a - b),
    Array.from({ length: 14 }, (_, index) => index + 1)
  );
  assert.deepEqual(labels(run, "one-shot"), ["Masked Vigilante"]);
  assert.deepEqual(labels(run, "special"), ["1 Black White and Blood Reprint"]);
  assert.deepEqual(labels(run, "collected").sort(), ["Vol. 1 TP", "Vol. 2 TP"]);
  assert.equal(run.issues.find((issue) => issue.key === "masked-vigilante")?.title, "Final Boss: Masked Vigilante");
});

test("M.A.S.K. and M.A.S.K. Origins become two runs", async () => {
  const { runs } = await read("m-a-s-k");
  const byTitle = new Map(runs.map((run) => [run.title, run]));
  assert.deepEqual([...byTitle.keys()].sort(), ["M.A.S.K.", "M.A.S.K. Origins"]);
  assert.equal(labels(byTitle.get("M.A.S.K.")!, "main").length, 9);
  assert.deepEqual(labels(byTitle.get("M.A.S.K.")!, "collected"), ["Vol. 1 TP"]);
  assert.deepEqual(labels(byTitle.get("M.A.S.K. Origins")!), ["1"]);
});

test("the Gehenna page becomes three runs, with Gehenna in Tokyo on its own", async () => {
  const { runs } = await read("gehenna-naked-aggression");
  const byTitle = new Map(runs.map((run) => [run.title, run]));
  assert.deepEqual([...byTitle.keys()].sort(), ["Gehenna Naked Aggression", "Gehenna in Tokyo", "Gehenna: Lust for Conquest"]);
  assert.deepEqual(labels(byTitle.get("Gehenna Naked Aggression")!, "main").sort(), ["1", "2", "3", "4"]);
  assert.equal(byTitle.get("Gehenna Naked Aggression")!.endYear, 2025);
  assert.equal(byTitle.get("Gehenna: Lust for Conquest")!.endYear, null);
  const tokyo = byTitle.get("Gehenna in Tokyo")!;
  assert.deepEqual(
    tokyo.issues.map((issue) => [issue.key, issue.kind, issue.title, issue.releaseDate]),
    [["one-shot", "one-shot", "Gehenna in Tokyo (One-shot)", "2026-06-10"]]
  );
});

test("every issue has a portrait cover, and variants are lettered with their artists where the credits match", async () => {
  const runs = (await Promise.all(["final-boss", "m-a-s-k", "gehenna-naked-aggression"].map((slug) => read(slug)))).flatMap((result) => result.runs);
  for (const issue of runs.flatMap((run) => run.issues)) {
    const cover = issue.editions.find((edition) => edition.default);
    assert.ok(isPortraitCover(cover?.imageUrl), `${issue.title} has a portrait cover`);
    assert.equal(new Set(issue.editions.map((edition) => edition.key)).size, issue.editions.length, `${issue.title} edition keys are unique`);
  }
  const tokyo = runs.find((run) => run.title === "Gehenna in Tokyo")!.issues[0];
  assert.equal(tokyo.editions[1].name, "Cover B (Marco Ferrari)");
  assert.match(tokyo.editions[1].key, /^v\d+$/);
});

test("a release that can't be read leaves its run out, and the others still come through", async () => {
  const { runs, problems } = await read("m-a-s-k", ["m-a-s-k-origins-1"]);
  assert.deepEqual(
    runs.map((run) => run.title),
    ["M.A.S.K."]
  );
  assert.ok(problems.some((problem) => /M\.A\.S\.K\. Origins was left unchanged/.test(problem.message)));
});

test("a series Image doesn't have is reported, not thrown", async () => {
  const { runs, problems } = await read("no-such-series");
  assert.deepEqual(runs, []);
  assert.match(problems[0].message, /no series at https:\/\/imagecomics\.com\/comics\/series\/no-such-series/);
});

test("importing twice changes nothing, and owned issues stay owned", async () => {
  tempDatabase();
  const { runs } = await read("gehenna-naked-aggression");
  importRuns(getDb(), runs);
  const issue = findIssue("gehenna-naked-aggression-2025", "1")!.issue;
  writeIssueStatus(issue.id, "owned");

  const counts = () =>
    getDb()
      .$client.prepare(
        "SELECT (SELECT count(*) FROM series) s, (SELECT count(*) FROM issues) i, (SELECT count(*) FROM editions) e, (SELECT count(*) FROM copies) c"
      )
      .get();
  const before = counts();
  const again = importRuns(getDb(), (await read("gehenna-naked-aggression")).runs);

  assert.deepEqual(again.problems, []);
  assert.deepEqual(counts(), before);
  assert.equal(findIssue("gehenna-naked-aggression-2025", "1")!.issue.id, issue.id);
  assert.equal((getDb().$client.prepare("SELECT count(*) n FROM copies WHERE issue_id = ?").get(issue.id) as { n: number }).n, 1);
});

test("a refresh without a cover keeps the cover already stored", async () => {
  tempDatabase();
  const { runs } = await read("gehenna-naked-aggression");
  importRuns(getDb(), runs);
  const coverless = runs.map((run) => ({
    ...run,
    issues: run.issues.map((issue) => ({ ...issue, editions: issue.editions.map((edition) => ({ ...edition, imageUrl: undefined })) }))
  }));
  importRuns(getDb(), coverless);
  assert.ok(isPortraitCover(findIssue("gehenna-naked-aggression-2025", "1")!.issue.imageUrl));
});

test("a run read again keeps its key when its start year moves", async () => {
  tempDatabase();
  const { runs } = await read("gehenna-naked-aggression");
  importRuns(getDb(), runs);
  const moved = runs.map((run) => ({ ...run, key: run.key.replace(/\d{4}$/, "2019"), startYear: 2019 }));
  const { written } = importRuns(getDb(), moved);
  assert.ok(written.some((run) => run.key === "gehenna-naked-aggression-2025"));
  assert.equal((getDb().$client.prepare("SELECT count(*) n FROM series WHERE source_url LIKE '%gehenna%'").get() as { n: number }).n, 3);
});

test("the fetcher names itself, waits a second between requests and serves repeats from its cache", async () => {
  const calls: { url: string; agent: string | null }[] = [];
  const waits: number[] = [];
  let clock = Date.now();
  const fetchPage = politeFetcher({
    cacheDir: mkdtempSync(path.join(tmpdir(), "image-cache-")),
    now: () => clock,
    wait: async (ms) => {
      waits.push(ms);
      clock += ms;
    },
    fetch: async (url, init) => {
      calls.push({ url: String(url), agent: new Headers(init?.headers).get("User-Agent") });
      return new Response(String(url).endsWith("/missing") ? "gone" : `<p>${url}</p>`, { status: String(url).endsWith("/missing") ? 404 : 200 });
    }
  });

  await fetchPage("https://example.com/a");
  await fetchPage("https://example.com/b");
  assert.equal(await fetchPage("https://example.com/a"), "<p>https://example.com/a</p>");
  assert.deepEqual(
    calls.map((call) => call.url),
    ["https://example.com/a", "https://example.com/b"]
  );
  assert.equal(calls[0].agent, userAgent);
  assert.deepEqual(waits, [1000]);

  clock += 2 * 24 * 60 * 60 * 1000;
  await fetchPage("https://example.com/a");
  assert.equal(calls.length, 3, "a stale page is fetched again");

  await assert.rejects(fetchPage("https://example.com/missing"), (error: unknown) => error instanceof FetchError && error.status === 404);
});
