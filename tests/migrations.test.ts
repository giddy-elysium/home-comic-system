import assert from "node:assert/strict";
import { cpSync, copyFileSync, existsSync, mkdtempSync, readdirSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";

import Database from "better-sqlite3";

import { fixtureSql, issueId, tempDatabase } from "./helpers";
import { closeDb, defaultMigrationsFolder, getDb, openDatabase } from "@/db";
import { catalogueSeed, seedRun, type SeedRun } from "@/db/seed";
import { readCatalog } from "@/lib/catalog";
import { readCollection } from "@/lib/collection-store";

const migrationFolders = readdirSync(defaultMigrationsFolder()).sort();
const beforeVariants = migrationFolders.indexOf("20261208223453_catalogue_tables") + 1;

function migrationsUpTo(count: number, extra?: { name: string; sql: string }) {
  const folder = mkdtempSync(path.join(tmpdir(), "migrations-"));
  for (const name of migrationFolders.slice(0, count)) cpSync(path.join(defaultMigrationsFolder(), name), path.join(folder, name), { recursive: true });
  if (extra) {
    mkdirSync(path.join(folder, extra.name));
    writeFileSync(path.join(folder, extra.name, "migration.sql"), extra.sql);
  }
  return folder;
}

type Mark = { issueId: number; status: "owned" | "wanted"; updatedAt: number };

/** Fills the catalogue as the tables were before variants, with plain SQL, so later schema changes don't affect it. */
function seedBeforeVariants(sqlite: Database.Database, runs: SeedRun[]) {
  const publisher = sqlite.prepare("INSERT INTO publishers (key, name) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET name = excluded.name RETURNING id");
  const series = sqlite.prepare(
    "INSERT INTO series (key, publisher_id, title, start_year, end_year, source, source_url) VALUES (?, ?, ?, ?, ?, 'catalogue', ?) RETURNING id"
  );
  const issue = sqlite.prepare(
    "INSERT INTO issues (series_id, key, label, kind, sort_key, title, release_date, source, source_url) VALUES (?, ?, ?, ?, ?, ?, ?, 'catalogue', ?) RETURNING id"
  );
  const edition = sqlite.prepare("INSERT INTO editions (issue_id, key, name, printing, is_default, image_url, source) VALUES (?, ?, ?, ?, ?, ?, 'catalogue')");
  sqlite.transaction(() => {
    for (const run of runs.map((entry) => seedRun.parse(entry))) {
      const publisherId = (publisher.get(run.publisher.key, run.publisher.name) as { id: number }).id;
      const seriesId = (series.get(run.key, publisherId, run.title, run.startYear, run.endYear, run.sourceUrl ?? null) as { id: number }).id;
      for (const entry of run.issues) {
        const issueId = (
          issue.get(seriesId, entry.key, entry.label, entry.kind, entry.sortKey, entry.title, entry.releaseDate, entry.issueUrl ?? null) as { id: number }
        ).id;
        for (const cover of entry.editions) edition.run(issueId, cover.key, cover.name, cover.printing, cover.default ? 1 : 0, cover.imageUrl ?? null);
      }
    }
  })();
}

function databaseBeforeVariants(marks: (ids: number[]) => Mark[], runs: SeedRun[] = []) {
  const file = tempDatabase();
  const db = openDatabase(file, migrationsUpTo(beforeVariants), { seed: false });
  seedBeforeVariants(db.$client, [...catalogueSeed, ...runs]);
  const ids = db.$client.prepare("SELECT id FROM issues ORDER BY id").pluck().all() as number[];
  const insert = db.$client.prepare("INSERT INTO issue_statuses (issue_id, status, updated_at) VALUES (?, ?, ?)");
  const rows = marks(ids);
  db.$client.transaction(() => rows.forEach((mark) => insert.run(mark.issueId, mark.status, mark.updatedAt)))();
  db.$client.close();
  return { file, rows };
}

const raw = (file: string) => new Database(file, { readonly: true });
const tables = (sqlite: Database.Database) => sqlite.prepare("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name").pluck().all();
const migrationNames = () => getDb().$client.prepare("SELECT name FROM __drizzle_migrations ORDER BY id").pluck().all();
const copyRows = () => getDb().$client.prepare("SELECT issue_id, edition_id, created_at, updated_at FROM copies ORDER BY issue_id").all();
const wishRows = () => getDb().$client.prepare("SELECT issue_id, edition_id, created_at, acquired_at FROM wishlist_entries ORDER BY issue_id").all();

test("a database from 0.5.0 upgrades to the catalogue and collection tables, and its test marks are dropped", () => {
  tempDatabase(fixtureSql("collection-before-variants.sql"));

  assert.deepEqual(readCollection(), {});
  assert.deepEqual(migrationNames(), migrationFolders);
  const names = tables(getDb().$client);
  for (const table of ["copies", "wishlist_entries", "reading_statuses", "series", "issues", "editions"]) assert.ok(names.includes(table), table);
  assert.ok(!names.includes("issue_statuses"));
  assert.deepEqual(
    readCatalog().map((run) => run.key),
    ["a-man-among-ye-2020", "new-mutants-2019"]
  );
});

test("each owned mark becomes one copy with the cover unknown, and each wanted mark an issue-level wishlist entry, with their saved times", () => {
  databaseBeforeVariants((ids) => [
    { issueId: ids[0], status: "owned", updatedAt: 1764950400 },
    { issueId: ids[1], status: "owned", updatedAt: 1764950500 },
    { issueId: ids[2], status: "wanted", updatedAt: 1764950600 }
  ]);
  const ids = getDb().$client.prepare("SELECT id FROM issues ORDER BY id").pluck().all() as number[];

  assert.deepEqual(copyRows(), [
    { issue_id: ids[0], edition_id: null, created_at: 1764950400, updated_at: 1764950400 },
    { issue_id: ids[1], edition_id: null, created_at: 1764950500, updated_at: 1764950500 }
  ]);
  assert.deepEqual(wishRows(), [{ issue_id: ids[2], edition_id: null, created_at: 1764950600, acquired_at: null }]);
  assert.deepEqual(readCollection(), { [ids[0]]: "owned", [ids[1]]: "owned", [ids[2]]: "wanted" });
});

test("reopening an upgraded database changes nothing", () => {
  databaseBeforeVariants((ids) => [
    { issueId: ids[0], status: "owned", updatedAt: 1764950400 },
    { issueId: ids[5], status: "wanted", updatedAt: 1764950600 }
  ]);
  const before = { names: migrationNames(), copies: copyRows(), wishes: wishRows(), catalogue: readCatalog() };

  closeDb();

  assert.deepEqual({ names: migrationNames(), copies: copyRows(), wishes: wishRows(), catalogue: readCatalog() }, before);
});

test("10,000 marks upgrade with the same totals and saved times", () => {
  const runs: SeedRun[] = Array.from({ length: 100 }, (_, r) => ({
    key: `run-${r}`,
    title: `Run ${r}`,
    publisher: { key: "test", name: "Test" },
    startYear: 2000,
    issues: Array.from({ length: 100 }, (_, i) => ({
      key: String(i + 1),
      label: String(i + 1),
      kind: "main" as const,
      sortKey: i + 1,
      title: `Run ${r} #${i + 1}`,
      editions: [{ key: "a", name: "Cover A", default: true }]
    }))
  }));
  const { rows } = databaseBeforeVariants(
    (ids) => ids.slice(-10_000).map((id, n) => ({ issueId: id, status: n % 3 === 0 ? "wanted" : "owned", updatedAt: 1_700_000_000 + n })),
    runs
  );
  const owned = rows.filter((row) => row.status === "owned");
  const wanted = rows.filter((row) => row.status === "wanted");

  const sum = (sql: string) => getDb().$client.prepare(sql).get();
  assert.deepEqual(sum("SELECT count(*) AS n, sum(created_at) AS times FROM copies"), {
    n: owned.length,
    times: owned.reduce((total, row) => total + row.updatedAt, 0)
  });
  assert.deepEqual(sum("SELECT count(*) AS n, sum(created_at) AS times FROM wishlist_entries"), {
    n: wanted.length,
    times: wanted.reduce((total, row) => total + row.updatedAt, 0)
  });
  assert.equal(Object.keys(readCollection()).length, 10_000);
});

test("a migration that fails part-way leaves the database as it was, and says so", () => {
  const { file } = databaseBeforeVariants((ids) => [{ issueId: ids[0], status: "owned", updatedAt: 1764950400 }]);
  const broken = migrationsUpTo(migrationFolders.length, {
    name: "99991231000000_broken",
    sql: "CREATE TABLE half_done (id integer);\nSELECT no_such_column FROM copies;"
  });

  assert.throws(
    () => openDatabase(file, broken),
    (error: Error) => /Upgrading the database failed, so .* was left as it was\. A copy from just before the upgrade is at .*backups/.test(error.message)
  );

  const sqlite = raw(file);
  assert.equal(sqlite.prepare("SELECT count(*) FROM __drizzle_migrations").pluck().get(), beforeVariants);
  assert.ok(tables(sqlite).includes("issue_statuses"));
  assert.ok(!tables(sqlite).includes("copies"));
  assert.ok(!tables(sqlite).includes("half_done"));
  assert.deepEqual(sqlite.prepare("SELECT status, updated_at FROM issue_statuses").all(), [{ status: "owned", updated_at: 1764950400 }]);
  sqlite.close();
});

test("a backup is taken before upgrading, and restoring it gives back the marks from before", () => {
  const { file, rows } = databaseBeforeVariants((ids) => [
    { issueId: ids[0], status: "owned", updatedAt: 1764950400 },
    { issueId: ids[1], status: "wanted", updatedAt: 1764950500 }
  ]);
  getDb();
  closeDb();

  const backups = readdirSync(path.join(path.dirname(file), "backups")).filter((name) => name.startsWith(path.basename(file, ".db")));
  assert.equal(backups.length, 1);
  const restored = `${file}.restored.db`;
  copyFileSync(path.join(path.dirname(file), "backups", backups[0]), restored);

  const sqlite = raw(restored);
  assert.equal(sqlite.prepare("SELECT count(*) FROM __drizzle_migrations").pluck().get(), beforeVariants);
  assert.deepEqual(sqlite.prepare("SELECT issue_id AS issueId, status, updated_at AS updatedAt FROM issue_statuses ORDER BY issue_id").all(), rows);
  sqlite.close();
});

test("a new database, or one already up to date, is not backed up", async () => {
  const file = tempDatabase();
  getDb();
  closeDb();
  getDb();

  assert.equal(
    existsSync(path.join(path.dirname(file), "backups")) &&
      readdirSync(path.join(path.dirname(file), "backups")).some((name) => name.startsWith(path.basename(file, ".db"))),
    false
  );
  assert.deepEqual(readCollection(), {});
  assert.ok(await issueId("new-mutants-2019", "1"));
});
