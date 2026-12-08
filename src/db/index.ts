import "server-only";

import { mkdirSync } from "node:fs";
import path from "node:path";

import Database from "better-sqlite3";
import { drizzle, type BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";

import { relations } from "./relations";
import { seedCatalogue } from "./seed";

type Db = BetterSQLite3Database<typeof relations> & { $client: Database.Database };

const globalForDb = globalThis as unknown as { db?: Db };

function openDb(): Db {
  const projectRoot = path.join(/* turbopackIgnore: true */ process.cwd());
  const file = path.resolve(projectRoot, process.env.DATABASE_PATH ?? "data/collection.db");
  mkdirSync(path.dirname(file), { recursive: true });

  const sqlite = new Database(file);
  sqlite.pragma("journal_mode = WAL");

  const db = drizzle({ client: sqlite, relations });
  migrate(db, { migrationsFolder: path.join(projectRoot, "src", "db", "migrations") });
  seedCatalogue(db);
  return db;
}

export function closeDb() {
  globalForDb.db?.$client.close();
  globalForDb.db = undefined;
}

export function getDb(): Db {
  globalForDb.db ??= openDb();
  return globalForDb.db;
}
