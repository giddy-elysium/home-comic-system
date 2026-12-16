import { tempDatabase } from "./helpers";

import assert from "node:assert/strict";
import { before, beforeEach, mock, test } from "node:test";

import { getDb } from "@/db";
import { seedCatalogue, type SeedRun } from "@/db/seed";
import { readCatalog } from "@/lib/catalog";
import { writeIssueStatus } from "@/lib/collection-store";
import { importRuns, reconcileRun, refreshSeedRun } from "@/lib/sources/import";
import type { ImportProblem } from "@/lib/sources/types";

mock.module("next/cache", { namedExports: { revalidatePath: () => undefined } });

let actions: typeof import("@/app/actions");

before(async () => {
  actions = await import("@/app/actions");
});

const cover = (n: number) => `https://cdn.imagecomics.com/assets/i/releases/${n}/cover_400x600_crop.jpg`;
const socialCard = "https://cdn.imagecomics.com/assets/i/releases/9/card_1200x630_fit_center-center.jpg";
const page = (key: string) => `https://imagecomics.com/comics/releases/regicide-${key}`;

function regicide(change: (issues: SeedRun["issues"]) => SeedRun["issues"] = (issues) => issues): SeedRun {
  const issues: SeedRun["issues"] = ["1", "2", "3", "4"].map((key, index) => ({
    key,
    label: key,
    kind: "main",
    sortKey: index + 1,
    title: `Regicide #${key}`,
    releaseDate: `2026-0${index + 1}-15`,
    issueUrl: page(key),
    editions: [{ key: "a", name: "Cover A", default: true, imageUrl: cover(index + 1) }]
  }));
  return {
    key: "regicide-2026",
    title: "Regicide",
    publisher: { key: "image", name: "Image" },
    startYear: 2026,
    endYear: 2026,
    sourceUrl: "https://imagecomics.com/comics/series/regicide",
    issues: change(issues)
  };
}

const stored = () => readCatalog().find((run) => run.key === "regicide-2026")!;
const issueOf = (key: string) => stored().issues.find((issue) => issue.key === key)!;
const sqlRows = (sql: string) => getDb().$client.prepare(sql).all();

beforeEach(() => {
  tempDatabase();
  seedCatalogue(getDb(), [regicide()]);
});

test("a refreshed record missing its release date is reported, and the stored date is kept", () => {
  const { problems } = importRuns(getDb(), [regicide((issues) => issues.map((issue) => (issue.key === "2" ? { ...issue, releaseDate: "" } : issue)))]);
  assert.deepEqual(
    problems.map((problem) => problem.message),
    ["Regicide #2 has no release date in this refresh, so the stored date was kept."]
  );
  assert.equal(issueOf("2").releaseDate, "2026-02-15");
});

test("a refreshed record that matches two stored issues is listed for review, and neither changes", () => {
  const before = sqlRows("SELECT id, key, title, source_url FROM issues ORDER BY id");
  const { problems } = importRuns(getDb(), [
    regicide((issues) => issues.map((issue) => (issue.key === "4" ? { ...issue, title: "Regicide #4 (renumbered)", issueUrl: page("3") } : issue)))
  ]);

  assert.deepEqual(
    problems.map((problem) => problem.message),
    ["Regicide #4 could be #4 or #3, which are both stored, so neither was changed. Check them, then refresh again."]
  );
  assert.deepEqual(sqlRows("SELECT id, key, title, source_url FROM issues ORDER BY id"), before);
});

test("a record whose key changed but whose address didn't keeps its issue, and the copies on it", () => {
  writeIssueStatus(issueOf("3").id, "owned");
  const id = issueOf("3").id;
  importRuns(getDb(), [
    regicide((issues) => issues.map((issue) => (issue.key === "3" ? { ...issue, key: "3-renamed", title: "Regicide #3 retitled" } : issue)))
  ]);

  assert.equal(issueOf("3").id, id);
  assert.equal(issueOf("3").title, "Regicide #3 retitled");
  assert.equal(stored().issues.length, 4);
  assert.equal(sqlRows("SELECT * FROM copies WHERE issue_id = " + id).length, 1);
});

test("a cover that isn't a portrait is reported, and the stored cover is kept", () => {
  const { problems } = importRuns(getDb(), [
    regicide((issues) =>
      issues.map((issue) => (issue.key === "1" ? { ...issue, editions: [{ key: "a", name: "Cover A", default: true, imageUrl: socialCard }] } : issue))
    )
  ]);
  assert.deepEqual(
    problems.map((problem) => problem.message),
    ["Regicide #1 Cover A isn't a portrait cover image, so the stored cover was kept."]
  );
  assert.equal(issueOf("1").imageUrl, cover(1));
});

test("a title you corrected stays when a refresh brings the old title back", async () => {
  await actions.correctCatalogue({ target: "run", id: stored().id, title: "Regicide: The Kings" });
  await actions.correctCatalogue({ target: "issue", id: issueOf("1").id, title: "Regicide #1: Long Live", releaseDate: "2026-01-14" });

  importRuns(getDb(), [regicide((issues) => issues.map((issue) => ({ ...issue, title: `${issue.title} (refreshed)` })))]);

  assert.equal(stored().title, "Regicide: The Kings");
  assert.equal(stored().catalogueTitle, "Regicide");
  assert.partialDeepStrictEqual(issueOf("1"), {
    title: "Regicide #1: Long Live",
    releaseDate: "2026-01-14",
    catalogue: { title: "Regicide #1 (refreshed)", releaseDate: "2026-01-15" }
  });
  assert.equal(issueOf("2").title, "Regicide #2 (refreshed)");
});

test("a correction cleared, emptied or set back to the catalogue's value goes away", async () => {
  const id = issueOf("2").id;
  await actions.correctCatalogue({ target: "issue", id, title: "Something else", releaseDate: "" });
  assert.equal(issueOf("2").title, "Something else");
  assert.equal(issueOf("2").releaseDate, "2026-02-15");

  await actions.correctCatalogue({ target: "issue", id, title: "Regicide #2", releaseDate: "2026-02-15" });
  assert.equal(issueOf("2").catalogue, undefined);

  await actions.correctCatalogue({ target: "run", id: stored().id, title: "  " });
  assert.equal(stored().catalogueTitle, undefined);

  await assert.rejects(actions.correctCatalogue({ target: "issue", id, title: null, releaseDate: "15 February" }));
  await assert.rejects(actions.correctCatalogue({ target: "run", id: 99999, title: "Nobody" }), /Unknown run/);
  await assert.rejects(actions.correctCatalogue({ target: "issue", id: 99999, title: "Nobody", releaseDate: null }), /Unknown issue/);
});

test("a refresh that fails part-way leaves the catalogue exactly as it was", () => {
  const before = sqlRows("SELECT * FROM issues ORDER BY id");
  const retitled = regicide((issues) => issues.map((issue) => ({ ...issue, title: `${issue.title} (changed)` })));
  const broken: SeedRun = {
    ...regicide(),
    key: "broken-2026",
    title: "Broken",
    sourceUrl: "https://imagecomics.com/comics/series/broken",
    startYear: 2026,
    endYear: 2020
  };

  assert.throws(() => importRuns(getDb(), [retitled, broken]));
  assert.deepEqual(sqlRows("SELECT * FROM issues ORDER BY id"), before);
  assert.equal(
    readCatalog().some((run) => run.key === "broken-2026"),
    false
  );
});

test("refreshing a seed file keeps its key, title, dates, covers and the issues the refresh leaves out", () => {
  const current = regicide();
  const fresh: SeedRun = {
    ...regicide((issues) =>
      issues
        .filter((issue) => issue.key !== "4")
        .map((issue) =>
          issue.key === "1" ? { ...issue, releaseDate: "", editions: [{ key: "a", name: "Cover A", default: true, imageUrl: socialCard }] } : issue
        )
    ),
    key: "regicide-2025",
    title: "REGICIDE",
    endYear: null
  };
  const problems: ImportProblem[] = [];
  const refreshed = refreshSeedRun(current, fresh, problems)!;

  assert.partialDeepStrictEqual(refreshed, { key: "regicide-2026", title: "Regicide", endYear: 2026 });
  assert.deepEqual(
    refreshed.issues.map((issue) => issue.key),
    ["1", "2", "3", "4"]
  );
  assert.equal(refreshed.issues[0].releaseDate, "2026-01-15");
  assert.equal(refreshed.issues[0].editions[0].imageUrl, cover(1));
  assert.equal(problems.length, 2);

  const invalid = refreshSeedRun(current, { ...fresh, issues: [{ ...fresh.issues[0], editions: [] }] }, problems);
  assert.equal(invalid, null);
  assert.match(problems.at(-1)!.message, /^Regicide was left as it was/);
});

test("matching leaves a new issue as it is", () => {
  const run = regicide((issues) => [...issues, { ...issues[0], key: "5", label: "5", sortKey: 5, title: "Regicide #5", issueUrl: page("5") }]);
  const problems: ImportProblem[] = [];
  const matched = reconcileRun(
    run,
    stored().issues.map((issue) => ({ key: issue.key, label: issue.label, kind: issue.kind, issueUrl: issue.issueUrl, releaseDate: issue.releaseDate })),
    problems
  );
  assert.deepEqual(problems, []);
  assert.equal(matched.issues.at(-1)!.key, "5");
});
