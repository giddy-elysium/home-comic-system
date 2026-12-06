import { writeFileSync } from "node:fs";

import { openApiDocument } from "@/lib/api/openapi";

export const openApiFile = "docs/openapi.json";

export function openApiText() {
  return `${JSON.stringify(openApiDocument(), null, 2)}\n`;
}

if (process.argv[1]?.endsWith("write-openapi.ts")) {
  writeFileSync(openApiFile, openApiText());
  console.log(`Wrote ${openApiFile}`);
}
