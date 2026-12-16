import assert from "node:assert/strict";
import { test } from "node:test";

import type { CatalogIssue } from "@/lib/catalog";
import { isReleased, runCover, runStats } from "@/lib/run-stats";

let nextId = 1;
const issue = (kind: CatalogIssue["kind"], releaseDate: string | null, imageUrl = ""): CatalogIssue => ({
  id: nextId++,
  key: String(nextId),
  label: String(nextId),
  kind,
  title: "",
  releaseDate,
  imageUrl,
  issueUrl: ""
});

const on = "2026-12-09";

test("a run counts released issues, so announced ones aren't missing", () => {
  const issues = [
    issue("main", "2026-06-10"),
    issue("main", "2026-07-08"),
    issue("main", "2026-08-05"),
    issue("main", "2027-01-06"),
    issue("collected", "2027-01-06")
  ];
  const [first, second, third, , trade] = issues;
  const stats = runStats({ issues }, { [first.id]: "owned", [second.id]: "wanted", [trade.id]: "owned" }, on);
  assert.deepEqual(stats, { released: 3, owned: 1, missing: 2, wanted: 1, upcoming: 1, extrasOwned: 1, complete: false });

  const all = runStats({ issues }, { [first.id]: "owned", [second.id]: "owned", [third.id]: "owned" }, on);
  assert.equal(all.complete, true, "an issue not out yet doesn't stop a run being complete");
});

test("a run that is only a one-shot counts the one-shot", () => {
  const oneShot = issue("one-shot", "2026-06-10");
  assert.deepEqual(runStats({ issues: [oneShot] }, { [oneShot.id]: "owned" }, on), {
    released: 1,
    owned: 1,
    missing: 0,
    wanted: 0,
    upcoming: 0,
    extrasOwned: 0,
    complete: true
  });
  assert.equal(runStats({ issues: [] }, {}, on).complete, false);
});

test("10 released issues, 2 upcoming and an annual: owning #1 and the annual is 1 of 10, with the annual counted apart", () => {
  const main = Array.from({ length: 12 }, (_, index) => issue("main", index < 10 ? "2026-01-15" : "2027-03-01"));
  const annual = issue("annual", "2026-05-01");
  const stats = runStats({ issues: [...main, annual] }, { [main[0].id]: "owned", [annual.id]: "owned" }, on);
  assert.deepEqual(stats, { released: 10, owned: 1, missing: 9, wanted: 0, upcoming: 2, extrasOwned: 1, complete: false });
});

test("an issue moves from upcoming into the count on the day it comes out", () => {
  const issues = [issue("main", "2026-01-15"), issue("main", "2026-12-10")];
  assert.partialDeepStrictEqual(runStats({ issues }, {}, "2026-12-09"), { released: 1, upcoming: 1, missing: 1 });
  assert.partialDeepStrictEqual(runStats({ issues }, {}, "2026-12-10"), { released: 2, upcoming: 0, missing: 2 });
});

test("an issue without a date counts as out", () => {
  assert.equal(isReleased({ releaseDate: null }, on), true);
  assert.equal(isReleased({ releaseDate: on }, on), true);
  assert.equal(isReleased({ releaseDate: "2026-12-10" }, on), false);
});

test("a run's cover is its first main issue with one", () => {
  assert.equal(runCover({ issues: [issue("collected", null, "tp.jpg"), issue("main", null), issue("main", null, "2.jpg")] }), "2.jpg");
  assert.equal(runCover({ issues: [issue("one-shot", null, "os.jpg")] }), "os.jpg");
  assert.equal(runCover({ issues: [issue("main", null)] }), null);
});
