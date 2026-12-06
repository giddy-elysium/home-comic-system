import assert from "node:assert/strict";
import { test } from "node:test";

import { findIssue, findSeries } from "@/lib/catalog";

test("finds a run by its key", () => {
  assert.equal(findSeries("new-mutants")?.title, "New Mutants");
  assert.equal(findSeries("not-a-run"), undefined);
});

test("finds an issue with the issues either side of it", () => {
  const found = findIssue("new-mutants", "2");

  assert.equal(found?.issue.issueNumber, 2);
  assert.equal(found?.previous?.issueNumber, 1);
  assert.equal(found?.next?.issueNumber, 3);
});

test("has no previous issue for the first and no next issue for the last", () => {
  const series = findSeries("a-man-among-ye");
  const last = series?.issues.at(-1)?.issueNumber;

  assert.equal(findIssue("a-man-among-ye", "1")?.previous, undefined);
  assert.equal(findIssue("a-man-among-ye", String(last))?.next, undefined);
});

test("rejects unknown runs, unknown issues and keys that aren't whole numbers", () => {
  assert.equal(findIssue("not-a-run", "1"), undefined);
  assert.equal(findIssue("new-mutants", "999"), undefined);
  assert.equal(findIssue("new-mutants", "1.5"), undefined);
  assert.equal(findIssue("new-mutants", "abc"), undefined);
});
