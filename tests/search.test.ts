import assert from "node:assert/strict";
import { test } from "node:test";

import type { CatalogIssue, CatalogSeries } from "@/lib/catalog";
import { parseQuery, searchCatalog } from "@/lib/search";

let nextId = 1;
const issue = (label: string, kind: CatalogIssue["kind"] = "main"): CatalogIssue => ({
  id: nextId++,
  key: label.toLowerCase().replace(/\s+/g, "-"),
  label,
  kind,
  title: label,
  releaseDate: null,
  imageUrl: "",
  issueUrl: ""
});
const run = (key: string, title: string, publisher: string, startYear: number, endYear: number | null, issues: CatalogIssue[]): CatalogSeries => ({
  id: nextId++,
  key,
  title,
  publisher,
  startYear,
  endYear,
  sourceUrl: null,
  issues
});

const newMutants = run(
  "new-mutants-2019",
  "New Mutants",
  "Marvel",
  2019,
  2022,
  ["1", "2", "3", "4", "5", "12"].map((label) => issue(label))
);
const amongYe = run(
  "a-man-among-ye-2020",
  "A Man Among Ye",
  "Image",
  2020,
  2022,
  ["1", "2", "8"].map((label) => issue(label))
);
const catalog = [newMutants, amongYe];
const four = newMutants.issues[3];
const collection = { [four.id]: "owned" as const, [newMutants.issues[4].id]: "wanted" as const };

test("reads the title, the issue number and a year from what's typed", () => {
  assert.deepEqual(parseQuery("New Mutants #4"), { text: ["new", "mutants"], year: undefined, issueLabel: "4" });
  assert.deepEqual(parseQuery("mutants 2020 012"), { text: ["mutants"], year: "2020", issueLabel: "12" });
  assert.deepEqual(parseQuery("  A-Man  among "), { text: ["a", "man", "among"], year: undefined, issueLabel: undefined });
  assert.deepEqual(parseQuery("x-men #½"), { text: ["x", "men"], year: undefined, issueLabel: "½" });
  assert.deepEqual(parseQuery("x-men 1/2"), { text: ["x", "men"], year: undefined, issueLabel: "½" });
});

test("finds one issue in the right run, with its status", () => {
  const groups = searchCatalog("new mutants 4", catalog, collection);

  assert.equal(groups.length, 1);
  assert.equal(groups[0].series.key, "new-mutants-2019");
  assert.equal(groups[0].matchedIssue, true);
  assert.deepEqual(
    groups[0].hits.map((hit) => [hit.issue.label, hit.status]),
    [["4", "owned"]]
  );
});

test("lists a whole run when no issue number is typed", () => {
  const [group] = searchCatalog("among ye", catalog, collection);

  assert.equal(group.series.key, "a-man-among-ye-2020");
  assert.equal(group.matchedIssue, false);
  assert.equal(group.hits.length, group.series.issues.length);
  assert.equal(group.hits[0].status, null);
});

test("matches publishers, and an issue number on its own across runs", () => {
  assert.deepEqual(
    searchCatalog("image", catalog, collection).map((group) => group.series.key),
    ["a-man-among-ye-2020"]
  );
  assert.deepEqual(
    searchCatalog("#1", catalog, collection).map((group) => group.series.key),
    ["new-mutants-2019", "a-man-among-ye-2020"]
  );
});

test("filters by a year inside the run's years, and an ongoing run has no end", () => {
  const ongoing = run("x-men-2019", "X-Men", "Marvel", 2019, null, [issue("1")]);

  assert.deepEqual(
    searchCatalog("mutants 2021", catalog, collection).map((group) => group.series.key),
    ["new-mutants-2019"]
  );
  assert.deepEqual(searchCatalog("mutants 1991", catalog, collection), []);
  assert.deepEqual(
    searchCatalog("x-men 2026", [ongoing], {}).map((group) => group.series.key),
    ["x-men-2019"]
  );
});

test("finds nothing for an empty search, an unknown title or an issue the run doesn't have", () => {
  assert.deepEqual(searchCatalog("   ", catalog, collection), []);
  assert.deepEqual(searchCatalog("x-men", catalog, collection), []);
  assert.deepEqual(searchCatalog("among ye 99", catalog, collection), []);
});

test("an issue number matches the main run, not an annual with the same number", () => {
  const withAnnual = run("x-men-1991", "X-Men", "Marvel", 1991, 2001, [issue("1"), issue("Annual 1", "annual")]);

  const [group] = searchCatalog("x-men 1", [withAnnual], {});
  assert.deepEqual(
    group.hits.map((hit) => hit.issue.label),
    ["1"]
  );
});

test("keeps two runs with the same title apart, and a year picks one", () => {
  const x1963 = run("x-men-1963", "X-Men", "Marvel", 1963, 1981, [issue("1"), issue("4")]);
  const x1991 = run("x-men-1991", "X-Men", "Marvel", 1991, 2001, [issue("1"), issue("4")]);
  const marks = { [x1991.issues[1].id]: "owned" as const };

  assert.deepEqual(
    searchCatalog("x-men 4", [x1963, x1991], marks).map((group) => [group.series.key, group.hits.map((hit) => hit.status)]),
    [
      ["x-men-1963", [null]],
      ["x-men-1991", ["owned"]]
    ]
  );
  assert.deepEqual(
    searchCatalog("x-men 1991 4", [x1963, x1991], marks).map((group) => group.series.key),
    ["x-men-1991"]
  );
});

test("½ and 1/2 both find the half issue, and only the half issue", () => {
  const xmen = run("x-men-1991", "X-Men", "Marvel", 1991, 2001, [issue("½"), issue("1"), issue("2")]);
  for (const query of ["x-men ½", "x-men #½", "x-men 1/2", "½"]) {
    assert.deepEqual(
      searchCatalog(query, [xmen], {}).flatMap((group) => group.hits.map((hit) => hit.issue.label)),
      ["½"],
      query
    );
  }
});

test("dots and apostrophes don't split a title, so mask finds M.A.S.K. and dorc finds D'Orc", () => {
  const mask = run("m-a-s-k-2026", "M.A.S.K.", "Image", 2026, null, [issue("1")]);
  const dorc = run("dorc-2026", "D'Orc", "Image", 2026, null, [issue("1")]);
  const titles = (query: string) => searchCatalog(query, [mask, dorc, newMutants], {}).map((group) => group.series.title);
  assert.deepEqual(titles("mask"), ["M.A.S.K."]);
  assert.deepEqual(titles("m.a.s.k. 1"), ["M.A.S.K."]);
  assert.deepEqual(titles("dorc"), ["D'Orc"]);
  assert.deepEqual(titles("d'orc"), ["D'Orc"]);
});
