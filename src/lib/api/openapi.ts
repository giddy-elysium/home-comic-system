import { z } from "zod";

import packageJson from "../../../package.json";

import { searchQuery } from "./contracts";
import { tidySchema, type JsonSchema } from "./json-schema";

function referencedSchemas(from: unknown, all: Record<string, JsonSchema>, found: Record<string, JsonSchema> = {}) {
  if (Array.isArray(from)) for (const item of from) referencedSchemas(item, all, found);
  else if (from && typeof from === "object") {
    for (const [key, value] of Object.entries(from)) {
      const id = key === "$ref" && typeof value === "string" ? value.replace("#/components/schemas/", "") : undefined;
      if (id && all[id] && !found[id]) {
        found[id] = tidySchema(all[id]) as JsonSchema;
        referencedSchemas(all[id], all, found);
      } else referencedSchemas(value, all, found);
    }
  }
  return found;
}

export function openApiDocument() {
  const { schemas } = z.toJSONSchema(z.globalRegistry, { uri: (id) => `#/components/schemas/${id}` });
  const paths = searchPaths();
  return {
    openapi: "3.1.0",
    info: {
      title: "Comic Collection API",
      version: packageJson.version,
      description: "The routes the app serves. Saving goes through Server Actions, listed on the API page in the app.",
      license: { name: "MIT", identifier: "MIT" }
    },
    tags: [{ name: "Search", description: "Find runs and issues in the catalogue." }],
    paths,
    components: { schemas: referencedSchemas(paths, schemas as Record<string, JsonSchema>) }
  };
}

function searchPaths() {
  return {
    "/api/search": {
      get: {
        operationId: "searchCatalog",
        tags: ["Search"],
        summary: "Quick search results",
        description: "Searches the catalogue and returns the best matches with whether you own or want each one. The search box calls this as you type.",
        parameters: [{ name: "q", in: "query", required: false, schema: tidySchema(z.toJSONSchema(searchQuery, { io: "input" })), example: "new mutants 4" }],
        responses: {
          "200": {
            description: "The matches. `results` is empty when nothing matches or `q` is empty.",
            headers: { "Cache-Control": { description: "Always `no-store`, so marks are current.", schema: { type: "string" } } },
            content: { "application/json": { schema: { $ref: "#/components/schemas/SearchResponse" } } }
          }
        }
      }
    }
  };
}
