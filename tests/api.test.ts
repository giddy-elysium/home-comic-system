import { issueId, tempDatabase } from "./helpers";

import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { beforeEach, test } from "node:test";

import { validate } from "@scalar/openapi-parser";

import { GET as searchRoute } from "@/app/api/search/route";
import { GET as openApiRoute } from "@/app/api/openapi.json/route";
import { quickResultLimit, searchResponse } from "@/lib/api/contracts";
import { schemaFields, tidySchema, typeLabel } from "@/lib/api/json-schema";
import { openApiDocument } from "@/lib/api/openapi";
import { writeIssueStatus } from "@/lib/collection-store";

import { openApiFile, openApiText } from "../scripts/write-openapi";

const internalRoutes = new Set(["/api/openapi.json", "/api/docs/scalar.js"]);

async function search(q?: string) {
  const url = new URL("http://localhost/api/search");
  if (q !== undefined) url.searchParams.set("q", q);
  const response = searchRoute(new Request(url));
  return { response, body: searchResponse.parse(await response.json()) };
}

function routesUnder(folder: string, prefix = "/api"): string[] {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    if (entry.isFile()) return entry.name === "route.ts" ? [prefix] : [];
    return routesUnder(path.join(folder, entry.name), `${prefix}/${entry.name.replace(/^\[(.+)\]$/, "{$1}")}`);
  });
}

beforeEach(() => {
  tempDatabase();
});

test("search returns the issue first, with whether you own it, and is never cached", async () => {
  writeIssueStatus(await issueId("new-mutants-2019", "4"), "owned");
  const { response, body } = await search("new mutants 4");

  assert.equal(response.headers.get("Cache-Control"), "no-store");
  assert.equal(body.total, 1);
  assert.deepEqual(body.results[0], {
    href: "/runs/new-mutants-2019/issues/4",
    runLabel: "New Mutants · Marvel · 2019",
    issueLabel: "#4",
    imageUrl: body.results[0].imageUrl,
    status: "owned"
  });
});

test("search returns at most six quick results, with the full count", async () => {
  const { body } = await search("new mutants");

  assert.equal(body.results.length, quickResultLimit);
  assert.equal(body.total, 33);
  assert.deepEqual(
    body.results.map((result) => result.status),
    Array(quickResultLimit).fill(null)
  );
});

test("search handles empty, missing, long and odd input without failing", async () => {
  for (const q of [undefined, "", "   ", "x".repeat(5000), "#", "💥", "<script>", "%"]) {
    const { body } = await search(q);
    assert.deepEqual(body, { results: [], total: 0 }, `for ${JSON.stringify(q)}`);
  }
  assert.equal((await search(`new mutants 4${" ".repeat(200)}zzz`)).body.total, 1);
});

test("the OpenAPI document is valid, and served as JSON", async () => {
  const document = openApiDocument();
  const { valid, errors } = await validate(structuredClone(document));

  assert.deepEqual(errors, []);
  assert.ok(valid);
  assert.deepEqual(await openApiRoute().json(), document);
  assert.deepEqual(Object.keys(document.components.schemas).sort(), [
    "PreviewIssue",
    "PreviewRun",
    "QuickResult",
    "SearchResponse",
    "SeriesErrorEvent",
    "SeriesPreviewEvent",
    "SeriesProgressEvent"
  ]);
});

test("every route under src/app/api is documented, or listed as internal", () => {
  const documented = Object.keys(openApiDocument().paths);
  const routes = routesUnder(path.join(process.cwd(), "src", "app", "api"));

  assert.deepEqual(
    routes.filter((route) => !internalRoutes.has(route) && !documented.includes(route)),
    [],
    "Add the route to src/lib/api/openapi.ts"
  );
  assert.deepEqual(
    documented.filter((route) => !routes.includes(route)),
    [],
    "A documented route no longer exists"
  );
});

test("docs/openapi.json matches the app. Run npm run docs:api after changing a route", () => {
  assert.equal(readFileSync(openApiFile, "utf8").replace(/\r\n/g, "\n"), openApiText());
});

test("schemas read as a table of fields, without zod's internal limits", () => {
  const schema = tidySchema({
    $schema: "x",
    $ref: "#/$defs/Input",
    $defs: {
      Input: {
        type: "object",
        required: ["id"],
        properties: {
          id: { type: "integer", minimum: Number.MIN_SAFE_INTEGER, maximum: Number.MAX_SAFE_INTEGER, examples: [4] },
          tags: { type: "array", items: { type: "string" }, description: "Labels" },
          status: { anyOf: [{ enum: ["owned", "wanted"] }, { type: "null" }] }
        }
      }
    }
  }) as Record<string, unknown>;

  assert.equal(schema.$schema, undefined);
  assert.deepEqual(schemaFields(schema), [
    { name: "id", type: "integer", required: true, description: undefined, example: "4" },
    { name: "tags", type: "string[]", required: false, description: "Labels", example: undefined },
    { name: "status", type: '"owned" | "wanted" | null', required: false, description: undefined, example: undefined }
  ]);
  assert.deepEqual(schemaFields({ type: "string", description: "Raw text" }), [
    { name: "(the value itself)", type: "string", required: true, description: "Raw text", example: undefined }
  ]);
  assert.equal(typeLabel({}), "any");
});
