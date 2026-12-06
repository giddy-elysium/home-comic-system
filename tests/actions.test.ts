import { useTempDatabase } from "./helpers";

import assert from "node:assert/strict";
import { before, beforeEach, mock, test } from "node:test";

const revalidated: string[] = [];
const cookieJar = new Map<string, { value: string; options?: unknown }>();

mock.module("next/cache", { namedExports: { revalidatePath: (path: string) => revalidated.push(path) } });
mock.module("next/headers", {
  namedExports: {
    cookies: async () => ({
      set: (name: string, value: string, options?: unknown) => cookieJar.set(name, { value, options }),
      delete: (name: string) => cookieJar.delete(name)
    })
  }
});

let actions: typeof import("@/app/actions");
let store: typeof import("@/lib/collection-store");

before(async () => {
  actions = await import("@/app/actions");
  store = await import("@/lib/collection-store");
});

beforeEach(() => {
  useTempDatabase();
  revalidated.length = 0;
  cookieJar.clear();
});

test("marking an issue saves it and refreshes every page; null clears it", async () => {
  await actions.setIssueStatus({ seriesId: "new-mutants", issueNumber: 4, status: "owned" });
  await actions.setIssueStatus({ seriesId: "new-mutants", issueNumber: 5, status: "wanted" });
  assert.deepEqual(store.readCollection(), { "new-mutants": { 4: "owned", 5: "wanted" } });

  await actions.setIssueStatus({ seriesId: "new-mutants", issueNumber: 4, status: null });
  assert.deepEqual(store.readCollection(), { "new-mutants": { 5: "wanted" } });
  assert.deepEqual(revalidated, ["/", "/", "/"]);
});

test("marking rejects an unknown run, issue or status, and saves nothing", async () => {
  const bad = [
    { seriesId: "no-such-run", issueNumber: 1, status: "owned" },
    { seriesId: "new-mutants", issueNumber: 999, status: "owned" },
    { seriesId: "new-mutants", issueNumber: 0, status: "owned" },
    { seriesId: "new-mutants", issueNumber: 1.5, status: "owned" },
    { seriesId: "new-mutants", issueNumber: 1, status: "read" },
    { seriesId: "new-mutants", issueNumber: "1", status: "owned" },
    null
  ];
  for (const input of bad) {
    await assert.rejects(actions.setIssueStatus(input as never), Error, JSON.stringify(input));
  }
  assert.deepEqual(store.readCollection(), {});
  assert.deepEqual(revalidated, []);
});

test("importing 0.3.0 marks adds new ones, keeps newer ones and counts the rest", async () => {
  await actions.setIssueStatus({ seriesId: "new-mutants", issueNumber: 4, status: "wanted" });
  revalidated.length = 0;

  const result = await actions.importBrowserMarks(
    JSON.stringify({ "new-mutants": { 4: "owned", 5: "owned", 999: "owned", 6: "read" }, "no-such-run": { 1: "owned" } })
  );

  assert.deepEqual(result, { inserted: 1, skipped: 1, rejected: 3 });
  assert.deepEqual(store.readCollection(), { "new-mutants": { 4: "wanted", 5: "owned" } });
  assert.deepEqual(revalidated, ["/"]);
});

test("importing nothing new, or text that isn't marks, changes nothing", async () => {
  assert.deepEqual(await actions.importBrowserMarks("not json"), { inserted: 0, skipped: 0, rejected: 0 });
  assert.deepEqual(await actions.importBrowserMarks("[1,2]"), { inserted: 0, skipped: 0, rejected: 0 });
  await assert.rejects(actions.importBrowserMarks({ "new-mutants": { 4: "owned" } } as never));
  assert.deepEqual(store.readCollection(), {});
  assert.deepEqual(revalidated, []);
});

test("the theme is saved in a cookie for a year, and System clears it", async () => {
  await actions.setTheme("dark");
  assert.deepEqual(cookieJar.get("theme"), { value: "dark", options: { maxAge: 31536000, sameSite: "lax", path: "/" } });

  await actions.setTheme("system");
  assert.equal(cookieJar.has("theme"), false);
  assert.deepEqual(revalidated, ["/", "/"]);
});

test("the theme rejects anything but System, Light or Dark", async () => {
  for (const input of ["purple", "", null, 1]) {
    await assert.rejects(actions.setTheme(input), Error, JSON.stringify(input));
  }
  assert.equal(cookieJar.size, 0);
  assert.deepEqual(revalidated, []);
});
