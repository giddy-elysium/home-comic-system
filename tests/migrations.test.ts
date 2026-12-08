import assert from "node:assert/strict";
import { test } from "node:test";

import { fixtureSql, issueId, useTempDatabase } from "./helpers";
import { closeDb, getDb } from "@/db";
import { readCatalog } from "@/lib/catalog";
import { readCollection, writeIssueStatus } from "@/lib/collection-store";

const migrationNames = () => getDb().$client.prepare("SELECT name FROM __drizzle_migrations ORDER BY id").pluck().all();
const columns = (table: string) => (getDb().$client.pragma(`table_info(${table})`) as { name: string }[]).map((column) => column.name);

test("a database from 0.5.0 upgrades to the catalogue tables, and its test marks are dropped", () => {
  useTempDatabase(fixtureSql("collection-before-variants.sql"));

  assert.deepEqual(columns("issue_statuses"), ["issue_id", "status", "updated_at"]);
  assert.deepEqual(readCollection(), {});
  assert.deepEqual(
    readCatalog().map((run) => run.key),
    ["a-man-among-ye-2020", "new-mutants-2019"]
  );
});

test("an upgraded database records each migration by name, and marks work on it", async () => {
  useTempDatabase(fixtureSql("collection-before-variants.sql"));

  assert.deepEqual(migrationNames(), ["20261205230340_create_issue_statuses", "20261208223453_catalogue_tables"]);
  const one = await issueId("new-mutants-2019", "1");
  writeIssueStatus(one, "owned");
  assert.deepEqual(readCollection(), { [one]: "owned" });
});

test("reopening a database does not apply migrations twice or change ids", async () => {
  useTempDatabase(fixtureSql("collection-before-variants.sql"));
  const before = { names: migrationNames(), id: await issueId("a-man-among-ye-2020", "8") };
  writeIssueStatus(before.id, "wanted");

  closeDb();

  assert.deepEqual(migrationNames(), before.names);
  assert.equal(await issueId("a-man-among-ye-2020", "8"), before.id);
  assert.deepEqual(readCollection(), { [before.id]: "wanted" });
});

test("a new database starts with the catalogue and no marks", () => {
  const file = useTempDatabase();

  assert.deepEqual(readCollection(), {});
  assert.equal(getDb().$client.name, file);
  assert.equal(readCatalog().length, 2);
});
