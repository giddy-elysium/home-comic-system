import assert from "node:assert/strict";
import { test } from "node:test";

import { useTempDatabase } from "./helpers";
import { closeDb } from "@/db";
import { readCollection, writeIssueStatus } from "@/lib/collection-store";

test("saving, changing and clearing a mark persist after reopening", () => {
  useTempDatabase();

  writeIssueStatus("new-mutants", 4, "wanted");
  closeDb();
  assert.deepEqual(readCollection(), { "new-mutants": { 4: "wanted" } });

  writeIssueStatus("new-mutants", 4, "owned");
  closeDb();
  assert.deepEqual(readCollection(), { "new-mutants": { 4: "owned" } });

  writeIssueStatus("new-mutants", 4, null);
  closeDb();
  assert.deepEqual(readCollection(), {});
});

test("clearing an issue with no mark changes nothing", () => {
  useTempDatabase();
  writeIssueStatus("new-mutants", 5, "owned");

  writeIssueStatus("new-mutants", 6, null);

  assert.deepEqual(readCollection(), { "new-mutants": { 5: "owned" } });
});
