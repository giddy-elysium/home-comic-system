import assert from "node:assert/strict";
import { test } from "node:test";

import { readTheme } from "@/lib/theme";

test("reads a saved theme, and falls back to the system setting", () => {
  assert.equal(readTheme("dark"), "dark");
  assert.equal(readTheme("light"), "light");
  assert.equal(readTheme("system"), "system");
  assert.equal(readTheme(undefined), "system");
  assert.equal(readTheme("purple"), "system");
});
