# Comic Collection Portal

[![CI](https://github.com/giddy-elysium/home-comic-system/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/giddy-elysium/home-comic-system/actions/workflows/ci.yml)
[![Latest release](https://img.shields.io/github/v/tag/giddy-elysium/home-comic-system?label=version&sort=semver)](CHANGELOG.md)
[![License: PolyForm Noncommercial](https://img.shields.io/badge/license-PolyForm%20Noncommercial-blue.svg)](LICENSE)
[![Node.js 24](https://img.shields.io/badge/node-%E2%89%A524.23.0-339933?logo=node.js&logoColor=white)](.nvmrc)
[![Next.js 16](https://img.shields.io/badge/Next.js-16-000000?logo=next.js&logoColor=white)](https://nextjs.org/)
[![Dependabot](https://img.shields.io/badge/Dependabot-enabled-025E8C?logo=dependabot&logoColor=white)](.github/dependabot.yml)
[![Keep a Changelog v2.0.0](https://img.shields.io/badge/changelog-Keep%20a%20Changelog%20v2.0.0-%23E05735)](CHANGELOG.md)

Comic Collection Portal is a comic collection workspace focused on helping track owned issues, spot gaps in a run, and guide future back-issue hunting.

Browse series with their covers, mark each issue as owned or wanted, and see your progress through each run. Your collection is stored in a local SQLite database.

## Getting Started

### Requirements

- **Node.js 24** (24.23.0 or later, which comes with npm 11.21.3). The version is pinned in `.nvmrc`, so with nvm or fnm you can run `nvm use` / `fnm use`.
- **npm 11** (11.21.3 or later).

### Install and run

```bash
npm ci          # install the exact dependency versions from package-lock.json
npm run dev     # start the dev server at http://localhost:3000
```

Your collection (which issues are owned or wanted) is saved in a SQLite database at `data/collection.db`. The file is created automatically the first time the app runs, and git ignores it. To back up your collection, copy that file while the app is stopped.

### Scripts

| Command                 | What it does                                                                                                                                       |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run dev`           | Start the development server with hot reload                                                                                                       |
| `npm run build`         | Create a production build                                                                                                                          |
| `npm start`             | Serve the production build (run `npm run build` first)                                                                                             |
| `npm run lint`          | Check the code with ESLint                                                                                                                         |
| `npm run format`        | Format every file with Prettier (`format:check` only checks)                                                                                       |
| `npm run typecheck`     | Check TypeScript types                                                                                                                             |
| `npm test`              | Run the automated tests against temporary databases                                                                                                |
| `npm run test:coverage` | Run the tests and check code coverage against the minimums                                                                                         |
| `npm run test:pages`    | After `npm run build`, open every page in Chrome, in light and dark, check it for accessibility problems, and click through the four main journeys |
| `npm run docs:api`      | Write the OpenAPI document to `docs/openapi.json` after changing a route                                                                           |
| `npm run import:image`  | Read Image Comics series into the catalogue, such as `npm run import:image -- final-boss` (add `--dry-run` to only report)                         |
| `npm run sync:series`   | Refresh the Image runs in the committed catalogue seed from Image's site                                                                           |
| `npm run db:generate`   | Create a database migration after changing `src/db/schema.ts`                                                                                      |

CI runs `lint`, `format:check`, `typecheck`, `test:coverage`, `build` and `test:pages` on every pull request, and shows the test count, coverage and documented API routes in the run summary.

The app documents its own API at `/api-docs` (also linked from Settings): every route, with requests you can try, the Server Actions and their inputs, and the outside services it uses. It works offline. The OpenAPI document is at `/api/openapi.json`, and a copy is kept in [docs/openapi.json](docs/openapi.json).

### Optional configuration

Copy `.env.example` to `.env.local` to override settings. You don't need this to run the app.

- `DATABASE_PATH`: the location of the database file (default `data/collection.db`).
- `IMAGE_COMICS_FIXTURES`: a folder of saved Image Comics pages to read instead of imagecomics.com, such as `tests/fixtures/image-comics`. The page tests use it so they never reach Image's site.

### Refreshing series data

Issue and cover data for the sample runs is committed in `src/db/seed/catalog/`, one file per run, and loaded into the database when the app starts ([Database](docs/database.md#the-catalogue-seed)). To refresh A Man Among Ye from Image's site, keeping each issue's key:

```bash
npm run sync:series
```

The easiest way to add an Image Comics series is in the app: search on **Find**, then **Preview and add**. Pasting a link from imagecomics.com works too, including a one-shot that has no series page. To add series from the command line instead, give the name from its address on imagecomics.com:

```bash
npm run import:image -- final-boss m-a-s-k --dry-run   # report only
npm run import:image -- final-boss m-a-s-k
```

One Image page can hold several runs, so M.A.S.K. and M.A.S.K. Origins come in as two. Each run gets its issues, one-shots, specials and collected editions, with portrait covers and variant covers. Reading a series again updates it in place: copies, the wishlist and reading are never changed, and a value Image no longer gives is kept. Anything that couldn't be read is listed at the end. Pages are kept in `data/cache/` and fetched again after a day for Image's list of series, 12 hours for release lists and 30 days for releases.

## Documentation

The design lives in the [wiki](https://github.com/giddy-elysium/home-comic-system/wiki):

- [Current architecture](https://github.com/giddy-elysium/home-comic-system/wiki/Current-Architecture): how the app works today, and its known limits.
- [Target architecture](https://github.com/giddy-elysium/home-comic-system/wiki/Target-Architecture): where the code is heading.
- [Data model](https://github.com/giddy-elysium/home-comic-system/wiki/Data-Model): series, issues, editions, copies, the wishlist and reading status.
- [Architecture decisions](https://github.com/giddy-elysium/home-comic-system/wiki/Architecture-Decisions): what was decided, and why.

Docs that must match your checked-out version stay in [docs/](docs/README.md): the [database guide](docs/database.md) and the [contributing guide](docs/CONTRIBUTING.md).

## Roadmap

- [Roadmap](https://github.com/giddy-elysium/home-comic-system/wiki/Roadmap): each milestone's outcome, and what blocks each release. Milestones are named after the version they ship as.
- [Project board](https://github.com/users/giddy-elysium/projects/2): Backlog, Ready, In Progress, Review and Done.
- [Ready issues](https://github.com/users/giddy-elysium/projects/2/views/1?filterQuery=status%3AReady): where to start.

## Contributing

Pull request titles and commit messages start with a [Keep a Changelog](https://keepachangelog.com/en/2.0.0/) change type, such as `Added:` or `Fixed:`, and every change gets a [changelog](CHANGELOG.md) entry. See [docs/CONTRIBUTING.md](docs/CONTRIBUTING.md) for the workflow and how to release.

## License

Copyright (c) 2026 Desmond Collins. Released under the [PolyForm Noncommercial License 1.0.0](LICENSE): you may use, change and share it for any noncommercial purpose. Commercial use needs a separate licence from the author.
