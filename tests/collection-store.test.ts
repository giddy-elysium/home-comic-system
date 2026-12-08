import assert from "node:assert/strict";
import { test } from "node:test";

import { issueId, useTempDatabase } from "./helpers";
import { closeDb, getDb } from "@/db";
import { readCollection, writeIssueStatus } from "@/lib/collection-store";

test("saving, changing and clearing a mark persist after reopening", async () => {
  useTempDatabase();
  const four = await issueId("new-mutants-2019", "4");

  writeIssueStatus(four, "wanted");
  closeDb();
  assert.deepEqual(readCollection(), { [four]: "wanted" });

  writeIssueStatus(four, "owned");
  closeDb();
  assert.deepEqual(readCollection(), { [four]: "owned" });

  writeIssueStatus(four, null);
  closeDb();
  assert.deepEqual(readCollection(), {});
});

test("clearing an issue with no mark changes nothing", async () => {
  useTempDatabase();
  const five = await issueId("new-mutants-2019", "5");
  writeIssueStatus(five, "owned");

  writeIssueStatus(await issueId("new-mutants-2019", "6"), null);

  assert.deepEqual(readCollection(), { [five]: "owned" });
});

test("a mark must point at an issue in the catalogue", () => {
  useTempDatabase();
  getDb();

  assert.throws(
    () => writeIssueStatus(999_999, "owned"),
    (error: Error) => /FOREIGN KEY/.test(String(error.cause))
  );
  assert.deepEqual(readCollection(), {});
});
