import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { defineConfig } from "@playwright/test";

const servers = [
  { name: "pages", port: 3200 },
  { name: "journeys", port: 3201 }
].map(({ name, port }) => ({
  port,
  baseURL: `http://127.0.0.1:${port}`,
  databasePath: path.join(mkdtempSync(path.join(tmpdir(), `comic-collection-${name}-`)), "collection.db")
}));
const [pages, journeys] = servers;

export default defineConfig({
  testDir: "e2e",
  workers: 1,
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? [["list"], ["github"]] : "list",
  use: { channel: "chrome" },
  projects: [
    { name: "light", testMatch: "accessibility.spec.ts", use: { baseURL: pages.baseURL, colorScheme: "light" } },
    { name: "dark", testMatch: "accessibility.spec.ts", use: { baseURL: pages.baseURL, colorScheme: "dark" } },
    { name: "keyboard", testMatch: "keyboard.spec.ts", use: { baseURL: pages.baseURL } },
    { name: "api", testMatch: "api-docs.spec.ts", use: { baseURL: pages.baseURL } },
    { name: "journeys", testMatch: "journeys.spec.ts", use: { baseURL: journeys.baseURL } }
  ],
  webServer: servers.map(({ port, baseURL, databasePath }) => ({
    command: `node node_modules/next/dist/bin/next start -p ${port}`,
    url: `${baseURL}/collection`,
    env: { DATABASE_PATH: databasePath, IMAGE_COMICS_FIXTURES: "tests/fixtures/image-comics", NEXT_TELEMETRY_DISABLED: "1" },
    reuseExistingServer: false
  }))
});
