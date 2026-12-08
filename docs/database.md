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

The catalogue (what exists) has four tables, and your marks have one.

Every catalogue row has two identities that never change:

- **`id`**, a number other tables link to.
- **`key`**, the text used in addresses. A run's key is its title and start year, such as `x-men-1991` in `/runs/x-men-1991`. An issue's key is unique within its run, such as `4`, `0`, `half` or `annual-1` in `/runs/x-men-1991/issues/annual-1`.

Correcting a title or a printed label changes neither, so links and marks keep working. `new` is never a key, because `/runs/new` and `/runs/<key>/issues/new` are the add pages.

| Table            | Holds                                                                                                                                                                                                                                                                                                                  |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `publishers`     | `key` and `name`, such as `marvel` and Marvel.                                                                                                                                                                                                                                                                         |
| `series`         | One run or volume: `publisher_id`, `title`, `start_year`, and `end_year`, which is empty while the run is ongoing. X-Men (1991) and X-Men (2019) are two rows.                                                                                                                                                         |
| `issues`         | `series_id`, the printed `label` (`4`, `½`, `Annual 1`), its `kind` (`main`, `annual`, `special`, `one-shot` or `collected`), a `sort_key`, the `title`, and `release_date` as `YYYY-MM-DD`, or empty when unknown. A run lists its main issues by sort key, then annuals, specials, one-shots and collected editions. |
| `editions`       | Each cover and printing of an issue: `name` (Cover A, 3rd printing), `printing`, `is_default`, and the cover's `image_url`, `image_width` and `image_height`. Every issue has exactly one default edition, which gives its cover.                                                                                      |
| `issue_statuses` | Your marks: `issue_id`, `status` (`owned` or `wanted`) and `updated_at`. An issue with no row is unmarked.                                                                                                                                                                                                             |

Each catalogue row records its `source`: `catalogue` for rows from the seed, and `user` for ones you add later, which a catalogue refresh will leave alone.

## The catalogue seed

The catalogue comes from one JSON file per run in `src/db/seed/catalog/`, named after the run's key. Each time the app opens the database, it checks the files and adds or updates rows by key, inside one transaction. It never duplicates a row or changes an id, and if any file is invalid, it writes nothing. Dates such as `February 16, 2022` are stored as `2022-02-16`.

```json
{
  "key": "x-men-1991",
  "title": "X-Men",
  "publisher": { "key": "marvel", "name": "Marvel" },
  "startYear": 1991,
  "endYear": 2001,
  "issues": [
    {
      "key": "annual-1",
      "label": "Annual 1",
      "kind": "annual",
      "sortKey": 1,
      "title": "X-Men Annual #1",
      "releaseDate": "",
      "issueUrl": "https://…",
      "editions": [{ "key": "a", "name": "Cover A", "default": true, "imageUrl": "https://…" }]
    }
  ]
}
```

Keys go in the file, rather than being worked out from labels, so a corrected label never changes one. To add a run, add its file and list it in `src/db/seed/index.ts`.

## Changing the schema

The schema is defined in TypeScript in `src/db/schema.ts`, using [Drizzle ORM](https://orm.drizzle.team/).

1. Edit `src/db/schema.ts`.
2. Generate a migration, giving it a short descriptive name:

   ```bash
   npm run db:generate -- --name add_issue_notes
   ```

3. Commit the new folder in `src/db/migrations/`, such as `20261208214610_add_issue_notes/` with its `migration.sql` and `snapshot.json`, together with the schema change.

The app applies any new migrations automatically when it starts, so there is no separate migrate step.
