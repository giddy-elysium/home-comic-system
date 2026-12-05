# Comic Collection Portal

[![CI](https://github.com/giddy-elysium/home-comic-system/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/giddy-elysium/home-comic-system/actions/workflows/ci.yml)
[![Latest release](https://img.shields.io/github/v/tag/giddy-elysium/home-comic-system?label=version&sort=semver)](CHANGELOG.md)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Node.js 24](https://img.shields.io/badge/node-%E2%89%A524.13.1-339933?logo=node.js&logoColor=white)](.nvmrc)
[![Next.js 16](https://img.shields.io/badge/Next.js-16-000000?logo=next.js&logoColor=white)](https://nextjs.org/)
[![Dependabot](https://img.shields.io/badge/Dependabot-enabled-025E8C?logo=dependabot&logoColor=white)](.github/dependabot.yml)
[![Keep a Changelog v2.0.0](https://img.shields.io/badge/changelog-Keep%20a%20Changelog%20v2.0.0-%23E05735)](CHANGELOG.md)

Comic Collection Portal is a comic collection workspace focused on helping track owned issues, spot gaps in a run, and guide future back-issue hunting.

This first scaffold centers on a compact single-screen experience for `New Mutants (2019-2022)`, with official primary cover images, quick status marking, and a structure that can grow into profile syncing, marketplace discovery, and collection intelligence.

## Getting Started

### Requirements

- **Node.js 24** (24.13.1 or later). The version is pinned in `.nvmrc`, so with nvm or fnm you can run `nvm use` / `fnm use`.
- **npm 11** (11.8.0 or later), which comes with Node 24.

### Install and run

```bash
npm ci          # install the exact dependency versions from package-lock.json
npm run dev     # start the dev server at http://localhost:3000
```

Your collection (which issues are owned or wanted) is saved in a SQLite database at `data/collection.db`. The file is created automatically the first time the app runs, and git ignores it. To back up your collection, copy that file while the app is stopped.

### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the development server with hot reload |
| `npm run build` | Create a production build |
| `npm start` | Serve the production build (run `npm run build` first) |
| `npm run lint` | Check the code with ESLint |
| `npm run typecheck` | Check TypeScript types |
| `npm run sync:series` | Refresh series data from the publishers' sites |
| `npm run db:generate` | Create a database migration after changing `lib/db/schema.ts` |

CI runs `lint`, `typecheck` and `build` on every pull request.

### Optional configuration

Copy `.env.example` to `.env.local` to override settings. The only setting today is `DATABASE_PATH`, the location of the database file (default `data/collection.db`). You don't need this to run the app.

### Refreshing series data

Issue and cover data for the supported series is committed in `data/catalog/`. To re-download it from the publishers' sites:

```bash
npm run sync:series
```

## Documentation

See [docs/](docs/README.md) for how the app is organised and how the database works.

## Current Direction

- one-screen collection portal with a darker developer-tool visual style
- full `New Mutants (2019-2022)` run loaded with primary covers
- issue-level status tracking for owned and wanted books
- groundwork for future collection sync and marketplace lookup

## Future Shape

- import League of Comic Geeks pull lists into the collection
- identify missing issues across runs automatically
- link out to marketplaces to hunt for missing issues
- build a smarter collector dashboard around runs, gaps, and cover data

## Changelog and Commits

Notable changes are recorded in [CHANGELOG.md](CHANGELOG.md), following [Keep a Changelog 2.0.0](https://keepachangelog.com/en/2.0.0/) and [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

- Add each change to the `Unreleased` section in the same pull request as the change, written for people using the app rather than as a copy of the commit log.
- On release, rename `Unreleased` to the new version and date (`## [x.y.z] - YYYY-MM-DD`), and tag the release `vx.y.z`.

Commit messages and pull request titles start with one of the same six change types:

| Type | Use for |
| --- | --- |
| `Added` | New features |
| `Changed` | Changes to existing behaviour |
| `Deprecated` | Features that will be removed soon |
| `Removed` | Features that have been removed |
| `Fixed` | Bug fixes |
| `Security` | Vulnerability fixes |

For example: `Fixed: saved issue marks wiped on page load in dev mode`. When a commit covers more than one type, use the main one in the subject and list the rest in the body.

## License

This project is released under the MIT License.
