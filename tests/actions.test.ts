import { issueId, useTempDatabase } from "./helpers";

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
  const [four, five] = [await issueId("new-mutants-2019", "4"), await issueId("new-mutants-2019", "5")];
  await actions.setIssueStatus({ issueId: four, status: "owned" });
  await actions.setIssueStatus({ issueId: five, status: "wanted" });
  assert.deepEqual(store.readCollection(), { [four]: "owned", [five]: "wanted" });

  await actions.setIssueStatus({ issueId: four, status: null });
  assert.deepEqual(store.readCollection(), { [five]: "wanted" });
  assert.deepEqual(revalidated, ["/", "/", "/"]);
});

test("marking rejects an unknown issue or status, and saves nothing", async () => {
  const one = await issueId("new-mutants-2019", "1");
  const bad = [
    { issueId: 999_999, status: "owned" },
    { issueId: 0, status: "owned" },
    { issueId: 1.5, status: "owned" },
    { issueId: one, status: "read" },
    { issueId: String(one), status: "owned" },
    { seriesId: "new-mutants", issueNumber: 1, status: "owned" },
    null
  ];
  for (const input of bad) {
    await assert.rejects(actions.setIssueStatus(input as never), Error, JSON.stringify(input));
  }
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
