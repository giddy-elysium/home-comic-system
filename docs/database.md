# Database

Your collection is stored in [SQLite](https://sqlite.org/), a database that lives in a single file. There is no database server to install or run.

## Location

The default file is `data/collection.db`. To store it somewhere else, set `DATABASE_PATH` in `.env.local`:

```bash
DATABASE_PATH=D:/backups/comics/collection.db
```

The file and its folder are created the first time the app runs. Git ignores `data/*.db` files, so your collection is never committed.

## Backing up

Stop the app, then copy `data/collection.db` somewhere safe. To restore, stop the app and copy the file back.

If you copy the file while the app is running, also copy any `collection.db-wal` and `collection.db-shm` files next to it. They hold recent changes that haven't been written to the main file yet.

## Schema

There is one table, `issue_statuses`:

| Column         | Type    | Meaning                                           |
| -------------- | ------- | ------------------------------------------------- |
| `series_id`    | text    | Series ID from the catalog, such as `new-mutants` |
| `issue_number` | integer | Issue number within the series                    |
| `status`       | text    | `owned` or `wanted`                               |
| `updated_at`   | integer | When the status last changed (Unix time)          |

Each issue has at most one row; the primary key is `series_id` and `issue_number` together. An issue with no row is unmarked.

## Changing the schema

The schema is defined in TypeScript in `src/db/schema.ts`, using [Drizzle ORM](https://orm.drizzle.team/).

1. Edit `src/db/schema.ts`.
2. Generate a migration, giving it a short descriptive name:

   ```bash
   npm run db:generate -- --name add_issue_notes
   ```

3. Commit the new folder in `src/db/migrations/`, such as `20261208214610_add_issue_notes/` with its `migration.sql` and `snapshot.json`, together with the schema change.

The app applies any new migrations automatically when it starts, so there is no separate migrate step.
