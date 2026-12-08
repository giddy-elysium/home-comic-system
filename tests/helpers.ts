import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after } from "node:test";

import Database from "better-sqlite3";

import { closeDb } from "@/db";

const tempRoot = mkdtempSync(path.join(tmpdir(), "comic-collection-test-"));
let count = 0;

process.env.DATABASE_PATH = path.join(tempRoot, "unused.db");

after(() => {
  closeDb();
  rmSync(tempRoot, { recursive: true, force: true });
});

export function fixtureSql(name: string) {
  return readFileSync(path.join(__dirname, "fixtures", name), "utf8");
}

export function useTempDatabase(seedSql?: string) {
  closeDb();
  const file = path.join(tempRoot, `collection-${++count}.db`);
  if (seedSql) {
    const sqlite = new Database(file);
    sqlite.exec(seedSql);
    sqlite.close();
  }
  process.env.DATABASE_PATH = file;
  return file;
}

export async function issueId(runKey: string, issueKey: string) {
  const { findIssue } = await import("@/lib/catalog");
  const found = findIssue(runKey, issueKey);
  if (!found) throw new Error(`No issue ${runKey}/${issueKey}`);
  return found.issue.id;
}
