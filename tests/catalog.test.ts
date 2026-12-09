import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";

import { tempDatabase } from "./helpers";
import { getDb } from "@/db";
import { normaliseReleaseDate, seedCatalogue, seedRun, type SeedRun } from "@/db/seed";
import { findIssue, findSeries, issueName, readCatalog, yearsLabel } from "@/lib/catalog";

const edition = (imageUrl = "") => [{ key: "a", name: "Cover A", default: true, imageUrl }];

const xMen1991: SeedRun = {
  key: "x-men-1991",
  title: "X-Men",
  publisher: { key: "marvel", name: "Marvel" },
  startYear: 1991,
  endYear: 2001,
  issues: [
    { key: "annual-1", label: "Annual 1", kind: "annual", sortKey: 1, title: "X-Men Annual #1", releaseDate: "", editions: edition() },
    { key: "2", label: "2", kind: "main", sortKey: 2, title: "X-Men #2", releaseDate: "1991-11-01", editions: edition() },
    { key: "half", label: "½", kind: "main", sortKey: 0.5, title: "X-Men #½", releaseDate: "", editions: edition() },
    { key: "1", label: "1", kind: "main", sortKey: 1, title: "X-Men #1", releaseDate: "October 1, 1991", editions: edition() },
    { key: "0", label: "0", kind: "main", sortKey: 0, title: "X-Men #0", releaseDate: "", editions: edition() },
    {
      key: "4",
      label: "4",
      kind: "main",
      sortKey: 4,
      title: "X-Men #4",
      releaseDate: "February 16, 2022",
      editions: [
        { key: "a", name: "Cover A", default: true, imageUrl: "https://example.com/4a.jpg", imageWidth: 663, imageHeight: 1019 },
        { key: "printing-3", name: "3rd printing", printing: 3 }
      ]
    }
  ]
};

const xMen2019: SeedRun = {
  key: "x-men-2019",
  title: "X-Men",
  publisher: { key: "marvel", name: "Marvel" },
  startYear: 2019,
  endYear: null,
  issues: [{ key: "1", label: "1", kind: "main", sortKey: 1, title: "X-Men (2019) #1", releaseDate: "2019-10-16", editions: edition() }]
};

const tableCounts = () =>
  getDb()
    .$client.prepare(
      "SELECT (SELECT count(*) FROM publishers) publishers, (SELECT count(*) FROM series) series, (SELECT count(*) FROM issues) issues, (SELECT count(*) FROM editions) editions"
    )
    .get();

beforeEach(() => {
  tempDatabase();
  seedCatalogue(getDb(), [xMen1991, xMen2019]);
});

test("two runs with the same title are stored apart, with their publisher and years", () => {
  const runs = readCatalog().filter((run) => run.title === "X-Men");

  assert.deepEqual(
    runs.map((run) => [run.key, run.publisher, run.startYear, yearsLabel(run)]),
    [
      ["x-men-1991", "Marvel", 1991, "1991-2001"],
      ["x-men-2019", "Marvel", 2019, "2019-present"]
    ]
  );
  assert.notEqual(runs[0].id, runs[1].id);
  assert.equal(findIssue("x-men-2019", "1")?.issue.title, "X-Men (2019) #1");
});

test("issues sort #0, #½, #1, #2 and on, with annuals after the main run", () => {
  assert.deepEqual(findSeries("x-men-1991")?.issues.map(issueName), ["#0", "#½", "#1", "#2", "#4", "Annual #1"]);
});

test("only a number gets a # in an issue's name", () => {
  const names = [
    { kind: "special", label: "1 Black White and Blood Reprint" },
    { kind: "collected", label: "Vol. 1 TP" },
    { kind: "collected", label: "TP" },
    { kind: "one-shot", label: "Masked Vigilante" },
    { kind: "one-shot", label: "One-shot" },
    { kind: "annual", label: "Annual 2" }
  ] as const;
  assert.deepEqual(names.map(issueName), ["#1 Black White and Blood Reprint", "Vol. 1 TP", "TP", "Masked Vigilante", "One-shot", "Annual #2"]);
});

test("a 3rd printing is an edition of its issue, and the default edition gives the cover", () => {
  const issue = findIssue("x-men-1991", "4")!.issue;
  const rows = getDb()
    .$client.prepare("SELECT key, name, printing, is_default, image_width, image_height FROM editions WHERE issue_id = ? ORDER BY id")
    .all(issue.id);

  assert.deepEqual(rows, [
    { key: "a", name: "Cover A", printing: 1, is_default: 1, image_width: 663, image_height: 1019 },
    { key: "printing-3", name: "3rd printing", printing: 3, is_default: 0, image_width: null, image_height: null }
  ]);
  assert.equal(issue.imageUrl, "https://example.com/4a.jpg");
});

test("release dates are stored as ISO dates, and a blank date as unknown", () => {
  const dates = Object.fromEntries(findSeries("x-men-1991")!.issues.map((issue) => [issue.key, issue.releaseDate]));

  assert.equal(dates["4"], "2022-02-16");
  assert.equal(dates["1"], "1991-10-01");
  assert.equal(dates["2"], "1991-11-01");
  assert.equal(dates["0"], null);
});

test("unreadable or impossible release dates are rejected", () => {
  for (const text of ["16/02/2022", "Smarch 1, 2022", "February 30, 2022", "2022-13-01"]) {
    assert.throws(() => normaliseReleaseDate(text), /Unrecognised release date/, text);
  }
});

test("seeding again duplicates nothing and changes no ids", () => {
  const before = { counts: tableCounts(), ids: readCatalog().flatMap((run) => run.issues.map((issue) => `${run.key}/${issue.key}=${issue.id}`)) };

  seedCatalogue(getDb(), [xMen1991, xMen2019]);
  seedCatalogue(getDb(), [xMen1991, xMen2019]);

  assert.deepEqual(tableCounts(), before.counts);
  assert.deepEqual(
    readCatalog().flatMap((run) => run.issues.map((issue) => `${run.key}/${issue.key}=${issue.id}`)),
    before.ids
  );
});

test("correcting an issue's label keeps its id and its address", () => {
  const before = findIssue("x-men-1991", "half")!.issue;
  const corrected = { ...xMen1991, issues: xMen1991.issues.map((issue) => (issue.key === "half" ? { ...issue, label: "1/2", title: "X-Men #1/2" } : issue)) };

  seedCatalogue(getDb(), [corrected]);

  const after = findIssue("x-men-1991", "half")!.issue;
  assert.equal(after.id, before.id);
  assert.equal(after.label, "1/2");
});

test("moving the default to another edition keeps one default", () => {
  const moved = {
    ...xMen1991,
    issues: xMen1991.issues.map((issue) =>
      issue.key === "4"
        ? {
            ...issue,
            editions: [
              { key: "a", name: "Cover A" },
              { key: "printing-3", name: "3rd printing", printing: 3, default: true }
            ]
          }
        : issue
    )
  };

  seedCatalogue(getDb(), [moved]);

  const issue = findIssue("x-men-1991", "4")!.issue;
  assert.deepEqual(getDb().$client.prepare("SELECT key FROM editions WHERE issue_id = ? AND is_default = 1").pluck().all(issue.id), ["printing-3"]);
});

test("the seed checks keys, defaults and duplicates before anything is written", () => {
  const issue = xMen2019.issues[0];
  const bad: [string, SeedRun][] = [
    ["key with capitals", { ...xMen2019, key: "X-Men-2019" }],
    ["reserved key", { ...xMen2019, key: "new" }],
    ["two defaults", { ...xMen2019, issues: [{ ...issue, editions: [...edition(), { key: "b", name: "Cover B", default: true }] }] }],
    ["no default", { ...xMen2019, issues: [{ ...issue, editions: [{ key: "a", name: "Cover A" }] }] }],
    ["repeated issue key", { ...xMen2019, issues: [issue, issue] }],
    ["unknown kind", { ...xMen2019, issues: [{ ...issue, kind: "poster" as never }] }]
  ];

  for (const [name, run] of bad) {
    assert.equal(seedRun.safeParse(run).success, false, name);
  }
  const counts = tableCounts();
  assert.throws(() => seedCatalogue(getDb(), [{ ...xMen2019, key: "x-men-2020" }, bad[2][1]]));
  assert.deepEqual(tableCounts(), counts);
});

test("finds an issue with the issues either side of it, and nothing for unknown keys", () => {
  const found = findIssue("x-men-1991", "1");
  assert.equal(found?.previous?.key, "half");
  assert.equal(found?.next?.key, "2");

  assert.equal(findIssue("x-men-1991", "0")?.previous, undefined);
  assert.equal(findIssue("x-men-1991", "annual-1")?.next, undefined);
  assert.equal(findIssue("no-such-run", "1"), undefined);
  assert.equal(findIssue("x-men-1991", "999"), undefined);
  assert.equal(findSeries("x-men"), undefined);
});

test("the app's own catalogue is seeded with keys that include the start year", () => {
  const keys = readCatalog().map((run) => run.key);

  assert.ok(keys.includes("new-mutants-2019"));
  assert.ok(keys.includes("a-man-among-ye-2020"));
  assert.equal(findSeries("new-mutants-2019")?.issues.length, 33);
});
