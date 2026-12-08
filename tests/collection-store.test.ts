import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";

import { issueId, tempDatabase } from "./helpers";
import { closeDb, getDb } from "@/db";
import { seedCatalogue } from "@/db/seed";
import { CopiesHaveDetailsError, readCollection, readReading, writeIssueStatus, writeReading } from "@/lib/collection-store";

const rows = (sql: string, ...params: unknown[]) =>
  getDb()
    .$client.prepare(sql)
    .all(...params);

beforeEach(() => {
  tempDatabase();
});

test("saving, changing and clearing a mark persist after reopening", async () => {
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

test("marking owned twice keeps one copy, with the only cover the issue has", async () => {
  const four = await issueId("new-mutants-2019", "4");
  const [cover] = rows("SELECT id FROM editions WHERE issue_id = ?", four) as { id: number }[];

  writeIssueStatus(four, "owned");
  writeIssueStatus(four, "owned");

  assert.deepEqual(rows("SELECT issue_id, edition_id FROM copies"), [{ issue_id: four, edition_id: cover.id }]);
});

test("marking owned leaves the cover unknown when the issue has more than one", async () => {
  seedCatalogue(getDb(), [
    {
      key: "x-men-1991",
      title: "X-Men",
      publisher: { key: "marvel", name: "Marvel" },
      startYear: 1991,
      issues: [
        {
          key: "1",
          label: "1",
          kind: "main",
          sortKey: 1,
          title: "X-Men #1",
          editions: [
            { key: "a", name: "Cover A", default: true },
            { key: "b", name: "Cover B" }
          ]
        }
      ]
    }
  ]);
  const one = await issueId("x-men-1991", "1");

  writeIssueStatus(one, "owned");

  assert.deepEqual(rows("SELECT edition_id FROM copies"), [{ edition_id: null }]);
});

test("buying a wanted issue adds the copy and marks the wishlist entry acquired, keeping the entry", async () => {
  const twelve = await issueId("new-mutants-2019", "12");
  writeIssueStatus(twelve, "wanted");
  writeIssueStatus(twelve, "wanted");
  assert.equal(rows("SELECT * FROM wishlist_entries").length, 1);

  writeIssueStatus(twelve, "owned");

  const [entry] = rows("SELECT acquired_at FROM wishlist_entries") as { acquired_at: number | null }[];
  assert.ok(entry.acquired_at);
  assert.equal(rows("SELECT * FROM copies").length, 1);
  assert.deepEqual(readCollection(), { [twelve]: "owned" });
});

test("wanting an issue again after buying it adds a new entry and keeps the acquired one", async () => {
  const twelve = await issueId("new-mutants-2019", "12");
  writeIssueStatus(twelve, "wanted");
  writeIssueStatus(twelve, "owned");

  writeIssueStatus(twelve, "wanted");

  assert.deepEqual(
    (rows("SELECT acquired_at IS NULL AS open FROM wishlist_entries ORDER BY id") as { open: number }[]).map((row) => row.open),
    [0, 1]
  );
  assert.deepEqual(rows("SELECT * FROM copies"), []);
});

test("a copy with details recorded is never removed by the quick toggle", async () => {
  const four = await issueId("new-mutants-2019", "4");
  writeIssueStatus(four, "owned");
  getDb().$client.prepare("UPDATE copies SET grade = 9.4, location = 'Box 3'").run();

  assert.throws(() => writeIssueStatus(four, null), CopiesHaveDetailsError);
  assert.throws(() => writeIssueStatus(four, "wanted"), CopiesHaveDetailsError);

  assert.deepEqual(rows("SELECT grade, location FROM copies"), [{ grade: 9.4, location: "Box 3" }]);
  assert.deepEqual(rows("SELECT * FROM wishlist_entries"), []);
  assert.deepEqual(readCollection(), { [four]: "owned" });
});

test("clearing an issue with no mark changes nothing", async () => {
  const five = await issueId("new-mutants-2019", "5");
  writeIssueStatus(five, "owned");

  writeIssueStatus(await issueId("new-mutants-2019", "6"), null);

  assert.deepEqual(readCollection(), { [five]: "owned" });
});

test("a mark must point at an issue in the catalogue", () => {
  assert.throws(
    () => writeIssueStatus(999_999, "owned"),
    (error: Error) => /FOREIGN KEY/.test(String(error.cause))
  );
  assert.deepEqual(readCollection(), {});
});

test("an issue can be read and rated without being owned", async () => {
  const seven = await issueId("new-mutants-2019", "7");
  assert.deepEqual(readReading(seven), { read: false, rating: null });

  writeReading(seven, { read: true, rating: 4 });
  closeDb();

  assert.deepEqual(readReading(seven), { read: true, rating: 4 });
  assert.deepEqual(readCollection(), {});

  writeReading(seven, { read: false, rating: null });
  assert.deepEqual(readReading(seven), { read: false, rating: null });
});

test("a rating is from 1 to 5", async () => {
  const seven = await issueId("new-mutants-2019", "7");

  for (const rating of [0, 6]) {
    assert.throws(
      () => writeReading(seven, { read: true, rating }),
      (error: Error) => /CHECK/.test(String(error.cause)),
      String(rating)
    );
  }
});
