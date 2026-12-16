import "server-only";

import { mkdirSync } from "node:fs";
import path from "node:path";

import Database from "better-sqlite3";
import { drizzle, type BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { readMigrationFiles } from "drizzle-orm/migrator";

import { relations } from "./relations";
import { seedCatalogue } from "./seed";

export type Db = BetterSQLite3Database<typeof relations> & { $client: Database.Database };

const globalForDb = globalThis as unknown as { db?: Db };

const projectRoot = () => path.join(/* turbopackIgnore: true */ process.cwd());

export const defaultMigrationsFolder = () => path.join(projectRoot(), "src", "db", "migrations");

function appliedMigrationCount(sqlite: Database.Database) {
  const table = sqlite.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = '__drizzle_migrations'").get();
  return table ? (sqlite.prepare("SELECT count(*) AS n FROM __drizzle_migrations").get() as { n: number }).n : 0;
}

const hasTables = (sqlite: Database.Database) =>
  sqlite.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'").get() !== undefined;

export function backupPath(file: string, now = new Date()) {
  const stamp = now.toISOString().replace(/[:.]/g, "-");
  return path.join(path.dirname(file), "backups", `${path.basename(file, ".db")}-${stamp}-before-upgrade.db`);
}

export function backupDatabase(sqlite: Database.Database, file: string) {
  const target = backupPath(file);
  mkdirSync(path.dirname(target), { recursive: true });
  sqlite.prepare("VACUUM INTO ?").run(target);
  return target;
}

/** Opens the database, upgrading it first. `seed: false` skips loading the catalogue, for a database kept at an older version. */
export function openDatabase(file: string, migrationsFolder = defaultMigrationsFolder(), { seed = true } = {}): Db {
  mkdirSync(path.dirname(file), { recursive: true });

  const sqlite = new Database(file);
  sqlite.pragma("journal_mode = WAL");
  const db = drizzle({ client: sqlite, relations });

  const pending = readMigrationFiles({ migrationsFolder }).length - appliedMigrationCount(sqlite);
  const backup = pending > 0 && hasTables(sqlite) ? backupDatabase(sqlite, file) : undefined;

  try {
    migrate(db, { migrationsFolder });
  } catch (cause) {
    sqlite.close();
    const saved = backup ? ` A copy from just before the upgrade is at ${backup}.` : "";
    throw new Error(`Upgrading the database failed, so ${file} was left as it was.${saved}`, { cause });
  }

  if (seed) seedCatalogue(db);
  return db;
}

export function closeDb() {
  globalForDb.db?.$client.close();
  globalForDb.db = undefined;
}

export function getDb(): Db {
  globalForDb.db ??= openDatabase(path.resolve(projectRoot(), process.env.DATABASE_PATH ?? "data/collection.db"));
  return globalForDb.db;
}
