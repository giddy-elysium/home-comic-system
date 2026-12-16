import { z } from "zod";

import packageJson from "../../../package.json";

import { imageSeriesRef, searchQuery } from "./contracts";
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
  const paths = { ...searchPaths(), ...imageComicsPaths() };
  return {
    openapi: "3.1.0",
    info: {
      title: "Comic Collection API",
      version: packageJson.version,
      description: "The routes the app serves. Saving goes through Server Actions, listed on the API page in the app.",
      license: { name: "PolyForm Noncommercial License 1.0.0", identifier: "PolyForm-Noncommercial-1.0.0" }
    },
    tags: [
      { name: "Search", description: "Find runs and issues in the catalogue." },
      { name: "Image Comics", description: "Read series from imagecomics.com to add them." }
    ],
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

function imageComicsPaths() {
  const event = { oneOf: ["SeriesProgressEvent", "SeriesPreviewEvent", "SeriesErrorEvent"].map((id) => ({ $ref: `#/components/schemas/${id}` })) };
  return {
    "/api/image-comics/series/{series}": {
      get: {
        operationId: "readImageSeries",
        tags: ["Image Comics"],
        summary: "Read a series for its preview",
        description:
          "Reads every release of an Image Comics series, one page a second, and streams one JSON object a line: a progress event before each page, then the preview, or an error. Pages are kept, so reading the series again is quick. Closing the request stops the reading.",
        parameters: [
          { name: "series", in: "path", required: true, schema: tidySchema(z.toJSONSchema(imageSeriesRef, { io: "input" })), example: "final-boss" }
        ],
        responses: {
          "200": {
            description: "Progress events, then a preview or an error event.",
            headers: { "Cache-Control": { description: "Always `no-store`.", schema: { type: "string" } } },
            content: { "application/x-ndjson": { schema: event } }
          },
          "400": {
            description: "The name isn't a valid series name.",
            content: { "application/json": { schema: { type: "object", properties: { error: { type: "string" } }, required: ["error"] } } }
          }
        }
      }
    }
  };
}
