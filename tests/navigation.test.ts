import assert from "node:assert/strict";
import { test } from "node:test";

import { sectionFor } from "@/lib/sections";
import { hrefWith, pickString } from "@/lib/query";

test("highlights the section a page belongs to, whatever the route to it", () => {
  assert.equal(sectionFor("/"), "collection");
  assert.equal(sectionFor("/collection"), "collection");
  assert.equal(sectionFor("/runs/new-mutants-2019"), "collection");
  assert.equal(sectionFor("/runs/new-mutants-2019/issues/4"), "collection");
  assert.equal(sectionFor("/copies/12"), "collection");
  assert.equal(sectionFor("/wishlist"), "wishlist");
  assert.equal(sectionFor("/pull-list"), "pull-list");
  assert.equal(sectionFor("/find"), "find");
  assert.equal(sectionFor("/runs/new"), "find");
  assert.equal(sectionFor("/runs/new-mutants-2019/issues/new"), "find");
  assert.equal(sectionFor("/search"), null);
  assert.equal(sectionFor("/settings"), null);
});

test("keeps the current filters when one changes, and drops empty ones", () => {
  assert.equal(hrefWith("/collection", { view: "list" }, { publisher: "Image" }), "/collection?view=list&publisher=Image");
  assert.equal(hrefWith("/collection", { view: "list", publisher: "Image" }, { publisher: undefined }), "/collection?view=list");
  assert.equal(hrefWith("/collection", {}, {}), "/collection");
});

test("reads the first value of a repeated query parameter", () => {
  assert.equal(pickString(["list", "shelves"]), "list");
  assert.equal(pickString("list"), "list");
  assert.equal(pickString(undefined), undefined);
});
