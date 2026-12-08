import assert from "node:assert/strict";
import { test } from "node:test";

import { catalog } from "@/lib/catalog";
import { parseQuery, searchCatalog } from "@/lib/search";

const collection = { "new-mutants": { 4: "owned" as const, 5: "wanted" as const } };

test("reads the title, the issue number and a year from what's typed", () => {
  assert.deepEqual(parseQuery("New Mutants #4"), { text: ["new", "mutants"], year: undefined, issueNumber: 4 });
  assert.deepEqual(parseQuery("mutants 2020 12"), { text: ["mutants"], year: "2020", issueNumber: 12 });
  assert.deepEqual(parseQuery("  A-Man  among "), { text: ["a", "man", "among"], year: undefined, issueNumber: undefined });
});

test("finds one issue in the right run, with its status", () => {
  const groups = searchCatalog("new mutants 4", catalog, collection);

  assert.equal(groups.length, 1);
  assert.equal(groups[0].series.id, "new-mutants");
  assert.equal(groups[0].matchedIssue, true);
  assert.deepEqual(
    groups[0].hits.map((hit) => [hit.issue.issueNumber, hit.status]),
    [[4, "owned"]]
  );
});

test("lists a whole run when no issue number is typed", () => {
  const [group] = searchCatalog("among ye", catalog, collection);

  assert.equal(group.series.id, "a-man-among-ye");
  assert.equal(group.matchedIssue, false);
  assert.equal(group.hits.length, group.series.issues.length);
  assert.equal(group.hits[0].status, null);
});

test("matches publishers, and an issue number on its own across runs", () => {
  assert.deepEqual(
    searchCatalog("image", catalog, collection).map((group) => group.series.id),
    ["a-man-among-ye"]
  );
  assert.deepEqual(
    searchCatalog("#1", catalog, collection).map((group) => group.series.id),
    ["new-mutants", "a-man-among-ye"]
  );
});

test("filters by a year inside the run's years", () => {
  assert.deepEqual(
    searchCatalog("mutants 2021", catalog, collection).map((group) => group.series.id),
    ["new-mutants"]
  );
  assert.deepEqual(searchCatalog("mutants 1991", catalog, collection), []);
});

test("finds nothing for an empty search, an unknown title or an issue the run doesn't have", () => {
  assert.deepEqual(searchCatalog("   ", catalog, collection), []);
  assert.deepEqual(searchCatalog("x-men", catalog, collection), []);
  assert.deepEqual(searchCatalog("among ye 99", catalog, collection), []);
});

test("keeps two runs with the same title apart, and a year picks one", () => {
  const issue = (issueNumber: number) => ({ issueNumber, title: `X-Men #${issueNumber}`, releaseDate: "", imageUrl: "", issueUrl: "" });
  const run = (id: string, rangeLabel: string) => ({ id, title: "X-Men", rangeLabel, publisher: "Marvel", issueCount: 2, issues: [issue(1), issue(4)] });
  const runs = [run("x-men-1963", "1963-1981"), run("x-men-1991", "1991-2001")];
  const marks = { "x-men-1991": { 4: "owned" as const } };

  const both = searchCatalog("x-men 4", runs, marks);
  assert.deepEqual(
    both.map((group) => [group.series.id, group.series.rangeLabel, group.hits.map((hit) => hit.status)]),
    [
      ["x-men-1963", "1963-1981", [null]],
      ["x-men-1991", "1991-2001", ["owned"]]
    ]
  );

  assert.deepEqual(
    searchCatalog("x-men 1991 4", runs, marks).map((group) => group.series.id),
    ["x-men-1991"]
  );
});
