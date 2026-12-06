import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { defineConfig } from "@playwright/test";

const port = 3200;
const databasePath = path.join(mkdtempSync(path.join(tmpdir(), "comic-collection-pages-")), "collection.db");

export default defineConfig({
  testDir: "e2e",
  workers: 1,
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? [["list"], ["github"]] : "list",
  use: { baseURL: `http://127.0.0.1:${port}`, channel: "chrome" },
  projects: [
    { name: "light", use: { colorScheme: "light" } },
    { name: "dark", use: { colorScheme: "dark" } }
  ],
  webServer: {
    command: `node node_modules/next/dist/bin/next start -p ${port}`,
    url: `http://127.0.0.1:${port}/collection`,
    env: { DATABASE_PATH: databasePath, NEXT_TELEMETRY_DISABLED: "1" },
    reuseExistingServer: false
  }
});
