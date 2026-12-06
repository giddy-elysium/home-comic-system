# Architecture

Comic Collection Portal is a single-page [Next.js](https://nextjs.org/) app (App Router). It shows a catalog of comic series and lets you mark each issue as owned or wanted. Your marks are stored in a local SQLite database.

## Folders

| Folder | What it holds |
| --- | --- |
| `src/app/` | Routes and server code: the page (`page.tsx`), the root layout, global styles, and the Server Actions that save changes (`actions.ts`). |
| `src/components/` | React components. The main screen is in `src/components/dashboard/`, one file per part of the screen. |
| `src/lib/` | Shared logic: the series catalog (`catalog.ts`), collection types and helpers (`collection.ts`), and reading and writing marks (`collection-store.ts`). |
| `src/db/` | The database: connection (`index.ts`), schema (`schema.ts`), migrations (`migrations/`) and series seed data (`seed/catalog/`). |
| `scripts/` | Developer tools, such as refreshing series data from publisher sites. |
| `tests/` | Automated tests (`npm test`) and their fixtures. Tests run against temporary databases. |
| `docs/` | This documentation. |
| `data/` | Your collection database (`collection.db`). Created automatically and ignored by git. |

Configuration files (`package.json`, `next.config.mjs`, `tsconfig.json`, `eslint.config.mjs`, `drizzle.config.ts`) stay in the project root, where their tools look for them.

## How data flows

1. **Page load.** `src/app/page.tsx` runs on the server. It reads your marks from the database and passes them, with the catalog, to the dashboard.
2. **Marking an issue.** The dashboard updates the screen straight away, then calls the `setIssueStatus` Server Action. The action checks the input with [zod](https://zod.dev/) (the series and issue must exist in the catalog), saves it, and refreshes the page data. If saving fails, the mark goes back to its previous state.
3. **First visit after upgrading.** Versions before the database stored marks in the browser. On first load, the dashboard sends any such marks to the `importBrowserMarks` action, which adds them to the database without overwriting existing marks, then removes them from the browser.

## Series catalog

The catalog is reference data, not your data, so it lives in committed JSON files rather than the database. Each series has an entry in `src/lib/catalog.ts` that points at its JSON file in `src/db/seed/catalog/`.

To refresh series data from the publishers' sites:

```bash
npm run sync:series
```

The script currently refreshes A Man Among Ye from Image Comics. New Mutants data is maintained by hand.

## Cover images

Covers load from the publishers' sites through Next.js image optimization, which resizes them for the screen. The allowed sites are listed under `images.remotePatterns` in `next.config.mjs`. Add a site there when a new series uses covers from somewhere else.
