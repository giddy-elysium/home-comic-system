import { tempDatabase } from "./helpers";

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { before, beforeEach, mock, test } from "node:test";

import { count, eq } from "drizzle-orm";

import { getDb } from "@/db";
import { copies, series, wishlistEntries } from "@/db/schema";
import type { SeriesEvent } from "@/lib/api/contracts";
import { readCatalog } from "@/lib/catalog";
import { readCollection, writeCoverStatus, writeIssueStatus } from "@/lib/collection-store";
import { runStats } from "@/lib/run-stats";
import { readSeriesEvents } from "@/lib/series-events";
import { AddSeriesError, addSeries, saveRuns } from "@/lib/sources/add-series";
import { FetchError } from "@/lib/sources/fetcher";
import { imageComicsSource, releaseSlug } from "@/lib/sources/image-comics";
import { imageLinkTarget } from "@/lib/sources/image-comics/links";
import { isPortraitCover } from "@/lib/sources/image-comics/parse";
import { fixtureFetcher } from "@/lib/sources/image-comics/live";
import { parseSeriesIndex, searchSeriesIndex, seriesIndexUrl } from "@/lib/sources/image-comics/series-index";
import { previewRuns } from "@/lib/sources/preview";
import type { Fetcher } from "@/lib/sources/types";

const fixtureDir = path.join(__dirname, "fixtures", "image-comics");
process.env.IMAGE_COMICS_FIXTURES = fixtureDir;

const revalidated: string[] = [];
mock.module("next/cache", { namedExports: { revalidatePath: (route: string) => revalidated.push(route) } });

let actions: typeof import("@/app/actions");
let route: typeof import("@/app/api/image-comics/series/[series]/route");

before(async () => {
  actions = await import("@/app/actions");
  route = await import("@/app/api/image-comics/series/[series]/route");
});

beforeEach(() => {
  tempDatabase();
  revalidated.length = 0;
});

const fixtures = fixtureFetcher(fixtureDir);
const source = imageComicsSource(fixtures);
const unreachable: Fetcher = async (url) => {
  throw new FetchError(url, 0);
};

const index = parseSeriesIndex(Object.values(JSON.parse(readFileSync(path.join(fixtureDir, "series-index.json"), "utf8")) as Record<string, string>)[0]);

const copiesOf = (issueId: number) => getDb().select({ n: count() }).from(copies).where(eq(copies.issueId, issueId)).get()!.n;
const seriesCount = () => getDb().select({ n: count() }).from(series).get()!.n;
const catalogueRun = (title: string) => readCatalog().find((run) => run.title === title)!;

async function streamed(slug: string) {
  const response = await route.GET(new Request(`http://localhost/api/image-comics/series/${slug}`), { params: Promise.resolve({ series: slug }) });
  const events: SeriesEvent[] = [];
  if (response.ok && response.body) await readSeriesEvents(response.body, (event) => events.push(event));
  return { response, events };
}

test("Image's series list gives every series once, with its name and address", () => {
  assert.equal(index.length, 688);
  assert.ok(index.some((entry) => entry.slug === "stillwater-by-zdarsky-pérez"));
  assert.equal(index.find((entry) => entry.slug === "d-orc")?.name, "D'Orc");
  assert.deepEqual(
    index.find((entry) => entry.slug === "final-boss"),
    { slug: "final-boss", name: "Final Boss", url: `${seriesIndexUrl}/final-boss` }
  );
});

test("searching Image's list matches every word, however dots are written, best match first", () => {
  assert.equal(searchSeriesIndex("final boss", index)[0].slug, "final-boss");
  assert.equal(searchSeriesIndex("mask", index)[0].slug, "m-a-s-k");
  assert.equal(searchSeriesIndex("m.a.s.k.", index)[0].slug, "m-a-s-k");
  assert.equal(searchSeriesIndex("gehenna", index)[0].slug, "gehenna-naked-aggression");
  assert.deepEqual(searchSeriesIndex("  ", index), []);
  assert.deepEqual(searchSeriesIndex("zzqx", index), []);
  assert.ok(searchSeriesIndex("the", index, 5).length <= 5);
});

test("reading a series reports progress before each release, and stops when cancelled", async () => {
  const seen: (number | null)[][] = [];
  await source.readSeries("final-boss", { onProgress: ({ done, total }) => seen.push([done, total]) });
  assert.deepEqual(seen[0], [0, null]);
  const total = seen.at(-1)![1]!;
  assert.ok(total > 10);
  assert.deepEqual(seen.at(-1), [total, total]);

  const controller = new AbortController();
  await assert.rejects(
    source.readSeries("final-boss", {
      signal: controller.signal,
      onProgress: ({ done }) => done === 3 && controller.abort()
    }),
    { name: "AbortError" }
  );
});

test("Image being unreachable reads as a plain message", async () => {
  const result = await imageComicsSource(unreachable).readSeries("final-boss");
  assert.deepEqual(result.runs, []);
  assert.equal(result.problems[0].message, "Image Comics couldn't be reached. Try again in a minute.");
});

test("adding a series saves its runs and a main-cover copy of each issue you own", async () => {
  const { runs } = await source.readSeries("final-boss");
  const run = runs.find((candidate) => candidate.title === "Final Boss")!;
  const owned = run.issues.filter((issue) => issue.kind === "main").map((issue) => issue.key);

  await addSeries(getDb(), () => source.readSeries("final-boss"), [{ key: run.key, owned }]);

  const saved = catalogueRun("Final Boss");
  for (const issue of saved.issues) assert.equal(copiesOf(issue.id), owned.includes(issue.key) ? 1 : 0, issue.label);
  const one = saved.issues.find((issue) => issue.key === owned[0])!;
  const copy = getDb().select().from(copies).where(eq(copies.issueId, one.id)).get()!;
  assert.ok(copy.editionId, "the main cover is recorded");
});

test("adding the same series again adds no second run or copy, and keeps a cover you already chose", async () => {
  const { runs } = await source.readSeries("m-a-s-k");
  const choices = runs.map((run) => ({ key: run.key, owned: run.issues.map((issue) => issue.key) }));
  await addSeries(getDb(), () => source.readSeries("m-a-s-k"), choices);
  const before = seriesCount();
  const mask = catalogueRun("M.A.S.K.");
  const first = mask.issues[0];

  writeIssueStatus(first.id, null);
  const variant = getDb().$client.prepare("SELECT id FROM editions WHERE issue_id = ? AND is_default = 0").get(first.id) as { id: number } | undefined;
  if (variant) writeCoverStatus(first.id, variant.id, "owned");
  else writeIssueStatus(first.id, "owned");

  await addSeries(getDb(), () => source.readSeries("m-a-s-k"), choices);
  assert.equal(seriesCount(), before);
  for (const issue of catalogueRun("M.A.S.K.").issues) assert.equal(copiesOf(issue.id), 1, issue.label);
});

test("owning an issue you wanted marks the wish bought", async () => {
  const { runs } = await source.readSeries("final-boss");
  const run = runs.find((candidate) => candidate.title === "Final Boss")!;
  await addSeries(getDb(), () => source.readSeries("final-boss"), [{ key: run.key, owned: [] }]);
  const issue = catalogueRun("Final Boss").issues[0];
  writeIssueStatus(issue.id, "wanted");

  await addSeries(getDb(), () => source.readSeries("final-boss"), [{ key: run.key, owned: [issue.key] }]);
  const wish = getDb().select().from(wishlistEntries).where(eq(wishlistEntries.issueId, issue.id)).get()!;
  assert.ok(wish.acquiredAt);
});

test("nothing is saved when Image can't be reached or the run has gone", async () => {
  const before = seriesCount();
  await assert.rejects(
    addSeries(getDb(), () => imageComicsSource(unreachable).readSeries("final-boss"), [{ key: "final-boss-2024", owned: [] }]),
    (error: Error) => {
      assert.ok(error instanceof AddSeriesError);
      assert.match(error.message, /^Nothing was saved\. Image Comics couldn't be reached/);
      return true;
    }
  );
  await assert.rejects(
    addSeries(getDb(), () => source.readSeries("final-boss"), [{ key: "no-such-run", owned: [] }]),
    AddSeriesError
  );
  await assert.rejects(
    addSeries(getDb(), () => source.readSeries("final-boss"), []),
    /Choose at least one run/
  );
  assert.equal(seriesCount(), before);
});

test("a run that fails its checks saves nothing, not even the runs before it", async () => {
  const { runs } = await source.readSeries("m-a-s-k");
  const broken = { ...runs[1], issues: [] as never[], key: "Not A Key" };
  const before = seriesCount();
  assert.throws(() => saveRuns(getDb(), [runs[0], broken], new Map()), AddSeriesError);
  assert.equal(seriesCount(), before);
});

test("a preview says which runs are already in the catalogue", async () => {
  const result = await source.readSeries("m-a-s-k");
  assert.ok(previewRuns(result, readCatalog()).every((run) => run.catalogueHref === null));

  await addSeries(getDb(), () => source.readSeries("m-a-s-k"), [{ key: result.runs[0].key, owned: [] }]);
  const preview = previewRuns(result, readCatalog());
  assert.equal(preview[0].catalogueHref, `/runs/${result.runs[0].key}`);
  assert.equal(preview[1].catalogueHref, null);
  assert.ok(preview[0].issues.every((issue) => issue.variants >= 0 && typeof issue.imageUrl === "string"));
});

test("the preview route streams progress, then the preview, and is never cached", async () => {
  const { response, events } = await streamed("m-a-s-k");
  assert.equal(response.headers.get("Cache-Control"), "no-store");
  assert.equal(events[0].type, "progress");
  const last = events.at(-1)!;
  assert.equal(last.type, "preview");
  if (last.type === "preview") assert.deepEqual(last.runs.map((run) => run.title).sort(), ["M.A.S.K.", "M.A.S.K. Origins"]);
});

test("the preview route sends an error for a series Image doesn't have, and refuses a bad name", async () => {
  const { events } = await streamed("no-such-series");
  assert.deepEqual(events.at(-1), { type: "error", message: "Image Comics has no series at https://imagecomics.com/comics/series/no-such-series." });

  const { response } = await streamed("Not a series!");
  assert.equal(response.status, 400);
});

test("the add action returns the run's page, or why nothing was saved", async () => {
  const { runs } = await source.readSeries("final-boss");
  const run = runs.find((candidate) => candidate.title === "Final Boss")!;

  assert.deepEqual(await actions.addImageSeries({ series: "final-boss", runs: [{ key: run.key, owned: ["1"] }] }), { href: `/runs/${run.key}` });
  assert.deepEqual(revalidated, ["/"]);

  const failed = await actions.addImageSeries({ series: "final-boss", runs: [{ key: "no-such-run", owned: [] }] });
  assert.match(failed.error ?? "", /^Nothing was saved\./);
  await assert.rejects(actions.addImageSeries({ series: "final-boss", runs: [] }));
});

test("stream lines split across chunks are put back together", async () => {
  const text = `${JSON.stringify({ type: "progress", done: 1, total: 2 })}\n${JSON.stringify({ type: "error", message: "No." })}\n`;
  const bytes = new TextEncoder().encode(text);
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(bytes.slice(0, 10));
      controller.enqueue(bytes.slice(10, 40));
      controller.enqueue(bytes.slice(40));
      controller.close();
    }
  });
  const events: SeriesEvent[] = [];
  await readSeriesEvents(body, (event) => events.push(event));
  assert.deepEqual(events, [
    { type: "progress", done: 1, total: 2 },
    { type: "error", message: "No." }
  ]);
});

test("a release with no series page becomes a run of one one-shot, with its date and cover", async () => {
  const { runs, problems, seriesRef } = await source.readRelease!("https://imagecomics.com/comics/releases/gray-lady-1");
  assert.deepEqual(problems, []);
  assert.equal(seriesRef, undefined);
  assert.equal(runs.length, 1);
  assert.partialDeepStrictEqual(runs[0], { key: "gray-lady-2025", title: "Gray Lady", startYear: 2025 });
  assert.partialDeepStrictEqual(runs[0].issues[0], { kind: "one-shot", title: "Gray Lady (One-shot)", releaseDate: "2025-12-24" });
  assert.ok(isPortraitCover(runs[0].issues[0].editions[0].imageUrl));
});

test("a release in a series hands over to the series, and a missing or unreachable one says so", async () => {
  assert.deepEqual(await source.readRelease!("final-boss-14"), { runs: [], problems: [], seriesRef: "final-boss" });
  assert.equal(
    (await source.readRelease!("no-such-release")).problems[0].message,
    "Image Comics has no release at https://imagecomics.com/comics/releases/no-such-release."
  );
  assert.match((await imageComicsSource(unreachable).readRelease!("gray-lady-1")).problems[0].message, /couldn't be reached/);
  assert.throws(() => releaseSlug("Not a release!"), /isn't an Image Comics release/);
});

test("a pasted link opens the right preview, or says why it can't", () => {
  assert.deepEqual(imageLinkTarget("https://imagecomics.com/comics/releases/gray-lady-1"), { href: "/find/image/releases/gray-lady-1" });
  assert.deepEqual(imageLinkTarget("https://imagecomics.com/comics/series/royals"), { href: "/find/image/royals" });
  assert.deepEqual(imageLinkTarget("https://www.imagecomics.com/comics/list/series/final-boss/releases"), { href: "/find/image/final-boss" });
  assert.deepEqual(imageLinkTarget("https://imagecomics.com/comics/series/stillwater-by-zdarsky-p%C3%A9rez"), {
    href: `/find/image/${encodeURIComponent("stillwater-by-zdarsky-pérez")}`
  });
  assert.match((imageLinkTarget("https://www.marvel.com/comics/issue/1") as { message: string }).message, /^Only Image Comics links work/);
  assert.match((imageLinkTarget("https://imagecomics.com/creators") as { message: string }).message, /isn't a series or a comic/);
  assert.match((imageLinkTarget("https://imagecomics.com/comics/series/Bad Name!") as { message: string }).message, /isn't a series or a comic/);
  assert.match((imageLinkTarget("http://") as { message: string }).message, /isn't a link/);
});

test("adding a one-shot release saves it as a run whose progress counts the one-shot", async () => {
  const result = await actions.addImageSeries({ series: "gray-lady-1", from: "release", runs: [{ key: "gray-lady-2025", owned: ["one-shot"] }] });
  assert.deepEqual(result, { href: "/runs/gray-lady-2025" });

  const run = catalogueRun("Gray Lady");
  assert.equal(run.issues[0].kind, "one-shot");
  assert.equal(run.sourceUrl, "https://imagecomics.com/comics/releases/gray-lady-1");
  assert.partialDeepStrictEqual(runStats(run, readCollection()), { released: 1, owned: 1, complete: true });
});
