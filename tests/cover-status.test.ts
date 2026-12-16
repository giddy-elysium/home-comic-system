import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";

import { issueId, tempDatabase } from "./helpers";
import { getDb } from "@/db";
import { editions } from "@/db/schema";
import { seedCatalogue } from "@/db/seed";
import { isEditionOf, readCatalog, readRunEditions } from "@/lib/catalog";
import { CopiesHaveDetailsError, readCollection, readCoverState, writeCoverStatus, writeIssueStatus } from "@/lib/collection-store";
import { runStats } from "@/lib/run-stats";

const rows = (sql: string, ...params: unknown[]) =>
  getDb()
    .$client.prepare(sql)
    .all(...params);

let one: number;
let seriesId: number;
let cover: Record<"a" | "b" | "c", number>;

beforeEach(async () => {
  tempDatabase();
  seedCatalogue(getDb(), [
    {
      key: "dorc-2026",
      title: "D'Orc",
      publisher: { key: "image", name: "Image" },
      startYear: 2026,
      issues: [
        {
          key: "1",
          label: "1",
          kind: "main",
          sortKey: 1,
          title: "D'Orc #1",
          editions: [
            { key: "a", name: "Cover A", default: true },
            { key: "v2", name: "Cover B" },
            { key: "v3", name: "Cover C" }
          ]
        }
      ]
    }
  ]);
  one = await issueId("dorc-2026", "1");
  seriesId = readCatalog().find((series) => series.key === "dorc-2026")!.id;
  const [a, b, c] = readRunEditions(seriesId)[one];
  cover = { a: a.id, b: b.id, c: c.id };
});

test("owning #1 Cover A and Cover C is two copies of one issue", () => {
  writeCoverStatus(one, cover.a, "owned");
  writeCoverStatus(one, cover.c, "owned");
  writeCoverStatus(one, cover.c, "owned");

  assert.deepEqual(readCoverState(seriesId), { owned: { [cover.a]: 1, [cover.c]: 1 }, wanted: {}, unknown: {} });
  assert.equal(readCollection()[one], "owned");
});

test("owning only a 2nd printing counts the issue as owned, once", () => {
  const reprint = getDb()
    .insert(editions)
    .values({ issueId: one, key: "a-2nd", name: "Cover A, 2nd printing", printing: 2, source: "catalogue" })
    .returning({ id: editions.id })
    .get().id;
  writeCoverStatus(one, reprint, "owned");

  assert.equal(readCollection()[one], "owned");
  const run = readCatalog().find((series) => series.key === "dorc-2026")!;
  assert.partialDeepStrictEqual(runStats(run, readCollection()), { released: 1, owned: 1, complete: true });
});

test("the default cover is listed first, and a cover only belongs to its own issue", () => {
  assert.deepEqual(
    readRunEditions(seriesId)[one].map((edition) => [edition.name, edition.isDefault]),
    [
      ["Cover A", true],
      ["Cover B", false],
      ["Cover C", false]
    ]
  );
  assert.equal(isEditionOf(cover.b, one), true);
  assert.equal(isEditionOf(cover.b, one + 999), false);
});

test("picking a cover for a copy marked owned before covers could be picked reuses that copy", () => {
  writeIssueStatus(one, "owned");
  assert.deepEqual(readCoverState(seriesId).unknown, { [one]: 1 });

  writeCoverStatus(one, cover.b, "owned");

  assert.deepEqual(rows("SELECT edition_id FROM copies"), [{ edition_id: cover.b }]);
  assert.deepEqual(readCoverState(seriesId).unknown, {});
});

test("wanting one cover keeps the others as they are, and owning it marks the want bought", () => {
  writeCoverStatus(one, cover.a, "owned");
  writeCoverStatus(one, cover.b, "wanted");
  assert.deepEqual(readCoverState(seriesId).wanted, { [cover.b]: true });

  writeCoverStatus(one, cover.b, "owned");
  const state = readCoverState(seriesId);
  assert.deepEqual(state.wanted, {});
  assert.deepEqual(state.owned, { [cover.a]: 1, [cover.b]: 1 });
  assert.deepEqual(rows("SELECT edition_id, acquired_at IS NOT NULL AS bought FROM wishlist_entries"), [{ edition_id: cover.b, bought: 1 }]);
});

test("clearing a cover removes only that cover, and the issue stays owned while any cover is", () => {
  writeCoverStatus(one, cover.a, "owned");
  writeCoverStatus(one, cover.c, "owned");
  writeCoverStatus(one, cover.a, null);
  assert.deepEqual(readCoverState(seriesId).owned, { [cover.c]: 1 });
  assert.equal(readCollection()[one], "owned");

  writeCoverStatus(one, cover.c, null);
  assert.equal(readCollection()[one], undefined);
});

test("a cover whose copy has details can't be cleared from the run page", () => {
  writeCoverStatus(one, cover.a, "owned");
  getDb().$client.prepare("UPDATE copies SET grade = 9.8").run();

  assert.throws(() => writeCoverStatus(one, cover.a, null), CopiesHaveDetailsError);
  assert.deepEqual(readCoverState(seriesId).owned, { [cover.a]: 1 });
});
