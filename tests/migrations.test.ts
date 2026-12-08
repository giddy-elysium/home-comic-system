import assert from "node:assert/strict";
import { test } from "node:test";

import { fixtureSql, useTempDatabase } from "./helpers";
import { closeDb, getDb } from "@/db";
import { readCollection } from "@/lib/collection-store";

const migrationCount = () => (getDb().$client.prepare("SELECT count(*) AS n FROM __drizzle_migrations").get() as { n: number }).n;

test("a database from before variant tracking keeps every mark and its saved time", () => {
  useTempDatabase(fixtureSql("collection-before-variants.sql"));

  assert.deepEqual(readCollection(), {
    "new-mutants": { 1: "owned", 2: "owned", 3: "wanted", 33: "owned" },
    "a-man-among-ye": { 1: "owned", 8: "wanted" }
  });

  const row = getDb()
    .query.issueStatuses.findFirst({
      where: { seriesId: "new-mutants", issueNumber: 1 }
    })
    .sync();
  assert.deepEqual(row?.updatedAt, new Date(1764950400 * 1000));
});

test("a database migrated by Drizzle 0.x has its applied migration recorded by name", () => {
  useTempDatabase(fixtureSql("collection-before-variants.sql"));

  const names = getDb().$client.prepare("SELECT name FROM __drizzle_migrations").pluck().all();
  assert.deepEqual(names, ["20261205230340_create_issue_statuses"]);
});

test("reopening a database does not apply migrations twice", () => {
  useTempDatabase(fixtureSql("collection-before-variants.sql"));
  const before = migrationCount();

  closeDb();

  assert.equal(migrationCount(), before);
  assert.equal(Object.keys(readCollection()).length, 2);
});

test("a new database starts empty", () => {
  const file = useTempDatabase();

  assert.deepEqual(readCollection(), {});
  assert.equal(getDb().$client.name, file);
  assert.ok(migrationCount() >= 1);
});
