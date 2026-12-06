import assert from "node:assert/strict";
import { test } from "node:test";

import { cn } from "@/lib/utils";

test("keeps a text size and a text colour together", () => {
  assert.equal(cn("text-label", "text-on-accent"), "text-label text-on-accent");
  assert.equal(cn("text-small font-semibold", "text-bg"), "text-small font-semibold text-bg");
});

test("lets a later size or colour replace an earlier one", () => {
  assert.equal(cn("text-small", "text-label"), "text-label");
  assert.equal(cn("text-text", "text-on-owned"), "text-on-owned");
});
