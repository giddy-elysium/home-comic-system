import assert from "node:assert/strict";
import { test } from "node:test";

import { useTempDatabase } from "./helpers";
import { parseBrowserMarks } from "@/lib/browser-import";
import { importIssueStatuses, readCollection, writeIssueStatus } from "@/lib/collection-store";

test("keeps catalogue issues and counts everything else as rejected", () => {
  const result = parseBrowserMarks(
    JSON.stringify({
      "new-mutants": { "1": "owned", "2": "wanted", "999": "owned", "1.5": "owned", abc: "owned", "3": "read" },
      "not-a-series": { "1": "owned" }
    })
  );

  assert.deepEqual(result.entries, [
    { seriesId: "new-mutants", issueNumber: 1, status: "owned" },
    { seriesId: "new-mutants", issueNumber: 2, status: "wanted" }
  ]);
  assert.equal(result.rejected, 5);
});

test("malformed browser data imports nothing", () => {
  for (const raw of ["not json", "null", "42", '"text"', "[1, 2]", '{"new-mutants": "owned"}']) {
    assert.deepEqual(parseBrowserMarks(raw), { entries: [], rejected: 0 }, raw);
  }
});

test("importing never overwrites an existing mark and counts match the database", () => {
  useTempDatabase();
  writeIssueStatus("new-mutants", 1, "wanted");

  const { entries } = parseBrowserMarks(JSON.stringify({ "new-mutants": { "1": "owned", "2": "owned" } }));
  assert.deepEqual(importIssueStatuses(entries), { inserted: 1, skipped: 1 });
  assert.deepEqual(readCollection(), { "new-mutants": { 1: "wanted", 2: "owned" } });

  assert.deepEqual(importIssueStatuses(entries), { inserted: 0, skipped: 2 });
});
