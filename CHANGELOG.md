# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/2.0.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.8.0] - 2026-12-16

### Added

- **Add a series from Image Comics in the app** (#26). Search on Find and the From Image Comics section lists Image's matching series, with a link to any already in your catalogue. Image's list of about 690 series is read once a day.
  - **Preview and add** reads the series with its progress showing, and Cancel stops it. Each run on the Image page is shown with its years, and its issues grouped into the main run, specials and one-shots, and collected editions, each with its cover, date and number of covers.
  - Choose which runs to add and what you own in each: none (the default), all released, or a choice of issues. **Add** saves the runs and your copies together, then opens the run page. Each owned issue is recorded with its main cover, which you can change on the run page.
  - Adding a series again updates it, and adds no second run or copy. An issue you wanted and now own is marked bought.
  - When Image can't be reached, Find says so and still searches your catalogue, and adding saves nothing.
  - Series whose address has accents, such as Stillwater by Zdarsky & Pérez, can be read too.
- **How a run's completion is counted** is written down in [docs/run-completion.md](docs/run-completion.md) (#45). A run page says what its figure counts, with a link to the rules.
- **Paste an Image Comics link on Find** (#102). A comic's link opens its preview, so a one-shot with no series page, such as Gray Lady, can be added as a run of its own. A comic that belongs to a series opens the series, and a series link opens its preview. A link from another site, or one that isn't a series or a comic, says so and saves nothing.
- **Correct a run's title, or an issue's title and release date**, on their pages (#44). The page shows what the catalogue has, and Undo my correction goes back to it. Corrections are kept when the catalogue is refreshed.

### Changed

- **The licence is now the [PolyForm Noncommercial License 1.0.0](LICENSE)**, in place of MIT. You may use, change and share the app for any noncommercial purpose; commercial use needs a separate licence from the author. Copies taken under MIT before this release keep their MIT terms.
- Image series whose names Image writes in capitals show in title case on Find, such as Regicide and D'Orc. When no Image series matches, Find suggests fewer words or pasting the comic's link, since a one-shot such as Gehenna in Tokyo sits on its series' page.
- Find no longer takes the focus when it opens, so `/` moves to the search box on every page, Find included (#18).
- Refreshing a series is safer (#44). Issues are matched by key and by their address on Image, and an issue that could be either of two stored ones is left alone and listed. A refresh with no date or no portrait cover for an issue keeps the stored one, and a failure part-way writes nothing. `npm run sync:series` checks every run before writing, and replaces each file in one step.

### Fixed

- Search results count a run the same way as everywhere else, so an issue not out yet no longer lowers its figure (#45, #21).
- Searching for `½` or `1/2`, such as `X-Men ½`, finds the half issue (#32).

## [0.7.0] - 2026-12-12

### Added

- `npm run import:image -- <series>` reads any Image Comics series into the catalogue, such as `final-boss` or `m-a-s-k`. Each run gets every issue (not only the recent ones), its one-shots, specials and collected editions, a portrait cover and the variant covers, lettered with their artists where Image credits them. `--dry-run` reports without writing ([README](README.md#refreshing-series-data)).
  - One Image page can hold several runs, so M.A.S.K. and M.A.S.K. Origins come in as two, and the Gehenna page as Naked Aggression, Gehenna in Tokyo and Lust for Conquest.
  - Reading a series again updates it in place and keeps each run's address. Copies, the wishlist and reading are never changed.
  - A release that can't be read leaves its run as it was, and is listed at the end with anything else to look at, such as a missing cover or date.
  - It names itself to Image's site, asks for one page a second, and keeps pages in `data/cache/`.

- **Pull List** (`/pull-list`), a first look: every issue announced for the runs in your catalogue, by month, with whether you own or want it. Choosing the runs to follow comes later.

### Changed

- **Collection shows one cover per run**, in small, medium or large, so more or fewer fit in a row. Under each cover are the run's progress and how many issues you own, are missing and want, with what's still to come and the extras you own (one-shots, specials and collected editions) on medium and large. A run with every released issue owned is marked Complete.
  - Missing counts only issues that are out, so an announced issue isn't missing until it's released.
  - Filter by status: complete, missing issues or wanted issues. Covers and List replace Shelves and List.
- **A run's page shows every cover of every issue**, so you can mark exactly the ones you have. The header shows the run's cover, how many released issues you own, and your copies and variants.
  - Each issue is a row with its date and a strip of its covers. Click a cover to mark it owned, and use its star to want it. Owning #1 Cover A and Cover C is two copies of one issue: the issue counts once toward the run, and the second cover counts as a variant.
  - Issues are grouped into the main run, then annuals, specials and one-shots, then collected editions. Missing shows only released issues.
  - A copy marked owned before covers could be picked says so, and clicking its cover records it on that copy rather than adding another.
  - Marking a cover while showing Missing, Owned or Wanted keeps its issue in the list, with the new mark, until you reload, leave the page or pick another filter, so a mis-click is easy to undo.
- **Find replaces Add** in the top bar, which now reads Collection, Wishlist, Pull List and Find. Find searches your catalogue and keeps **Add a series** for a run that isn't there. Searching Image Comics, new releases and opening a pasted Image link show as previews of what's coming. `/add` links go to Find.
- Search treats dots and apostrophes as part of a word, so `mask` finds M.A.S.K. and `dorc` finds D'Orc.
- `npm run sync:series` uses the same reader, so A Man Among Ye now has its two collected editions and its variant covers.
- A catalogue refresh without a cover or release date keeps the one already stored, rather than clearing it.

### Fixed

- A Man Among Ye shows its real covers, not Image's cropped social-media images (#36).
- Issue names put `#` only before a number, so a collection reads Vol. 1 TP, not Vol. 1 #TP.

## [0.6.0] - 2026-12-08

### Added

- **API reference** at `/api-docs`, linked from Settings: every route with requests you can try, the Server Actions with their inputs and results, and the outside services the app uses. It's generated from the same zod definitions the app checks input with, works offline, and follows the app's light and dark themes.
- The OpenAPI 3.1 document at `/api/openapi.json`, with a copy in `docs/openapi.json` (`npm run docs:api`). Tests check it is valid, up to date, and covers every route under `src/app/api`. CI shows the documented routes in its summary and keeps the file with each run.
- Prettier formats every file in one style and sorts Tailwind classes. `npm run format` formats the project, and CI fails when `npm run format:check` finds a file that isn't formatted. ESLint leaves style to Prettier. `.editorconfig` sets UTF-8, LF line endings and two-space indents for editors. The commit that formatted everything is in `.git-blame-ignore-revs`, so blame skips it ([Contributing](docs/CONTRIBUTING.md#formatting)).
- CI fails when installing prints a deprecated package or an install script not covered by `allowScripts`, and lists each one in its summary. A warning that can't be fixed yet goes in `install-warnings.json` with a reason and an issue. `npm run check:install` runs the same check locally ([Contributing](docs/CONTRIBUTING.md#dependencies)).
- Tests for the search API and for saving marks and the theme, including invalid input.
- An app icon, so browsers show it in the tab instead of asking for a missing one.

### Changed

- **The catalogue is stored in the database.** Publishers, runs, issues and their covers and printings each have an id that never changes and a key for addresses. Correcting a title or a printed label keeps both, so links and marks keep working. The JSON files in `src/db/seed/catalog/` are now seed data, loaded each time the app starts without duplicating anything ([Database](docs/database.md#schema)).
  - Runs with the same title are told apart by publisher and start year. Their keys include the year: New Mutants is now `/runs/new-mutants-2019`, and A Man Among Ye is `/runs/a-man-among-ye-2020`. The old addresses no longer work.
  - An issue can be `#0`, `#½`, `Annual #1` or any other printed label, with a kind (main run, annual, special, one-shot or collected edition). A run lists the main run in order, then the others.
  - Release dates are stored as dates, so `February 16, 2022` shows as 16 February 2022, and a missing one shows as unknown.
  - Marks saved before this version were test data and are removed on upgrade.
  - `npm run sync:series` writes the new seed format, and keeps each issue's key and the run's details.
- **Copies, wishlist entries and reading replace the single owned or wanted mark** ([Database](docs/database.md#schema)).
  - Each physical copy is its own row, with its cover (or unknown), and room for condition, grade, certificate, signature, location, price paid, purchase date and notes.
  - A wishlist entry is for an issue or one cover. Buying it records when, rather than deleting it.
  - Read or unread and a rating from 1 to 5 are kept per issue, separately from owning it.
  - Marking an issue owned adds one copy, with its cover when the issue has only one. Marking it wanted or clearing it removes that copy, but never a copy with details recorded.
  - **I bought it** adds the copy and marks the wishlist entry bought together, so a failed save leaves neither.
  - Upgrading turns each owned mark into one copy with the cover unknown, and each wanted mark into a wishlist entry for any cover, keeping when each was saved.
- Before upgrading the database, the app copies it to `data/backups/`. If any step of the upgrade fails, none of it is kept, and the error says where the copy is ([Database](docs/database.md#before-an-upgrade)).
- CI also runs on every push to a `release/` working branch, not only on pull requests and `main`.
- better-sqlite3 13, which includes its compiled binary for Windows, macOS and Linux. Installing no longer downloads it with the unmaintained `prebuild-install`, and no install script runs for it: `allowScripts` now denies one, because npm would otherwise try to compile it.
- The app needs Node 24.23.0 or later and npm 11.21.3 or later, which comes with it. An older npm stops with a clear message instead of failing to compile better-sqlite3. CI uses the latest Node 24.
- Dependabot now offers new major versions of better-sqlite3.
- ESLint 10, so installing no longer warns that ESLint 9 is unsupported. Dependabot now offers new major versions of ESLint. The React, accessibility and import rules that Next.js uses don't list ESLint 10 yet, so `overrides` lets them use it. They pass on it as they are.
- Drizzle 1.0 (release candidate 1.0.0-rc.6, pinned exactly), so installing no longer warns about the deprecated `@esbuild-kit` packages, and the `esbuild` override for them is gone. Each migration is now a folder in `src/db/migrations/`. The first time the app opens a database from an earlier version, Drizzle records the migrations it already has by name, and runs nothing twice.
- vue-demi's install script is denied in `allowScripts`, so installing no longer warns about it. It comes with Scalar, which draws the API reference, and only switches between Vue 2 and 3. The app serves Scalar's ready-built bundle, so the script has nothing to do.
- Linting now catches a plain `<a>` to a page in the app, such as `<a href="/collection">`, which Next.js's own check misses. Use `Link` for those.
- Next.js 16.5.1, jsdom 31 for the component tests, and `actions/cache` 6 in CI.

### Removed

- Copying marks from version 0.3.0, which kept them in the browser. They were for the two test runs, whose keys have changed. The Settings note about it is gone too.

## [0.5.0] - 2026-12-06

### Added

- A new look with light and dark themes, which follow your system setting. Headings use Source Serif 4 and text uses Inter.
- A top bar on every page with Collection, Wishlist (with a count of what you want), Add, a search box and Settings. Press `/` anywhere to search.
- **Collection** (`/collection`): every run as a shelf of covers with its progress, or as a list of what you own and want. Filter by publisher. An empty collection offers **Add your first comic**.
- **Run pages** (such as `/runs/new-mutants`): every issue in the run, filtered to all, missing, owned or wanted, with owned and wanted buttons on each issue.
- **Issue pages** (such as `/runs/new-mutants/issues/4`): the cover, owned and wanted, and links to the issues either side. Covers (with a sample second cover), copies and reading are shown as a preview of what's coming, and don't save yet.
- **Search**: type a title, an issue number or both, such as `new mutants 4`. Quick results appear under the search box with whether you own each one; use the arrow keys and Enter, or open all results on the search page, grouped by run.
- **Wishlist** (`/wishlist`): everything you want, grouped by run. **I bought it** marks an issue as owned and confirms it in a message that screen readers announce.
- **Add a comic** (`/add`): find a run in the catalogue first, so nothing is added twice, with a way to add a series that isn't there.
- **Settings** (`/settings`): choose System, Light or Dark, saved on this computer.
- Screens for adding a series, adding issues, adding and editing a copy, and backing up and restoring, marked **Preview**. They show what will be asked, and what a failed save looks like, but don't save yet.
- Search, filters and the view are kept in the address, so going back returns you to the same place.
- A "Skip to content" link for keyboard users, and a visible focus ring on every control.
- A clear message with **Try again** when a page can't load or a save fails.
- Accessibility checks with axe, the engine Lighthouse uses. `npm test` checks each component, and `npm run test:pages` opens every page in Chrome, in light and dark, and checks that Tab reaches every control with a visible focus ring. CI runs both.
- Journey tests click through the four main flows (check whether I own a book, browse and pick something to read, complete a run, add my first comics) and check that back returns to the same place.
- [Contributing](docs/CONTRIBUTING.md) lists the tests each kind of change needs.
- Each CI run shows the number of tests and how much code they cover in its summary. The run fails if coverage drops below the minimum. `npm run test:coverage` runs the same check locally.

### Changed

- `package.json` names the author, licence and repository, and states the Node and npm versions in `devEngines`, so `npm install` stops with a clear message on an older version.
- The app opens on your collection at `/collection`. The single dashboard page is replaced by the Collection, Run and Issue pages.
- Covers are shown whole, whatever their shape, instead of being cropped.
- Owned and Wanted are now labels you can read at a glance, and the buttons show which one is on.
- Only better-sqlite3 and esbuild may run install scripts. They are listed in `allowScripts` in `package.json`, ready for when npm starts blocking unapproved scripts.
- CI no longer sends Next.js usage telemetry.

## [0.4.0] - 2026-12-06

### Added

- Dependabot checks weekly for npm package and GitHub Actions updates. It skips major versions of `@types/node`, which must match the Node.js version the app runs on, of TypeScript and ESLint until Next.js supports their new major versions, and of better-sqlite3 until version 13 ships ready-made Windows builds.
- README badges for CI status, version, license, Node.js, Next.js and Dependabot.
- `DATABASE_PATH` setting to choose where the collection database is stored.
- Documentation: design, data model, decisions and roadmap in the [wiki](https://github.com/giddy-elysium/home-comic-system/wiki), and guides to the database and contributing in `docs/`.
- `npm run sync:series` to refresh series data.
- Contributing guide in `docs/CONTRIBUTING.md`, covering pull request titles, the changelog and releasing.
- Pull request titles are checked for a Keep a Changelog type. Pull requests can only merge into `main` once CI and the title check pass.
- An issue form that asks for the user story, problem, scope, acceptance criteria and verification.
- Pushing a version tag creates a GitHub Release with that version's changelog notes.
- Automated tests check that saved marks survive upgrades and that moving marks from the browser never overwrites what is already saved. They run in CI with `npm test`.

### Changed

- Cover images are now resized and optimized by Next.js, so pages load smaller images.
- The license now names Desmond Collins as copyright holder.
- Clearer wording on the main screen, written for collectors rather than developers.
- Source code now lives in `src/`, with the database schema, migrations and series data together in `src/db/`.
- CI cancels outdated runs and caches Next.js build output.
- **Breaking:** Your collection is now stored in a SQLite database on the server (`data/collection.db`) instead of the browser, so it is kept when browser data is cleared and is the same in every browser. Marks already saved in a browser are moved to the database automatically the first time that browser opens the app.

### Removed

- **Breaking:** The `/api/collection` and `/api/import/league` API routes, the JSON collection store and the `LEAGUE_IMPORT_USER_AGENT` setting. Importing a League of Comic Geeks pull list will return as a feature built on the database.
- The ideas backlog file.
- Strange Academy series data, which only covered issues #14 to #18. It can return once the full run is available.
- Unused placeholder cover images.

### Fixed

- `npm ci` failed on Windows without Visual Studio build tools, because the SQLite driver had to be compiled. It now installs a ready-made build.
- The production build warned that the whole project was being traced, because of how the database path was worked out.
- A deprecated package (`whatwg-encoding`) is no longer installed.
- Moving marks from the browser no longer stops at the first unreadable entry. Each entry is checked on its own, and the result counts what was added, what was already saved and what was skipped.

## [0.3.0] - 2026-12-05

### Added

- Continuous integration on GitHub Actions: every pull request is linted, type-checked and built on Node 24.
- `npm run typecheck` script.
- Getting Started section in the README, covering requirements, scripts and configuration.
- This changelog, and a README badge for the Keep a Changelog convention.

### Changed

- The app is now called Comic Collection Portal in the browser tab, page heading and README, and in the name the League import and series sync script send to other sites.
- Issue marks now stay in sync across open browser tabs.
- AGENTS.md is no longer generated when running `npm run dev` or `npm run build`.

### Removed

- **Breaking:** eBay marketplace search, including the `/api/marketplace/ebay` API route and the `EBAY_*` settings.
- Rarity and price estimates for missing issues, which were based on eBay listings.
- eBay from the list of marketplaces to search.

### Fixed

- Saved issue marks could be wiped when the page loaded in development mode.
- `npm run lint` failed, because Next.js 16 removed the `next lint` command.

## [0.2.0] - 2026-12-05

### Changed

- **Breaking:** Requires Node.js 24.13.1 or later and npm 11.8.0 or later. The Node version is pinned in `.nvmrc`.
- Upgraded to Next.js 16.5 and React 19.3.
- The npm package is renamed to `comic-collection-portal`.

### Security

- Resolved 7 vulnerabilities in dependencies reported by `npm audit` (1 critical, 5 high, 1 moderate).

## [0.1.0] - 2026-03-01

### Added

- Collection dashboard with series shelves and primary cover images, starting with New Mutants (2019-2022).
- Marking issues as owned or wanted, saved in the browser.
- Placeholder covers for series without cover data yet.
- Import of a League of Comic Geeks pull list through the API.
- Script to download issue and cover data from publisher sites.

[Unreleased]: https://github.com/giddy-elysium/home-comic-system/compare/v0.8.0...HEAD
[0.8.0]: https://github.com/giddy-elysium/home-comic-system/compare/v0.7.0...v0.8.0
[0.7.0]: https://github.com/giddy-elysium/home-comic-system/compare/v0.6.0...v0.7.0
[0.6.0]: https://github.com/giddy-elysium/home-comic-system/compare/v0.5.0...v0.6.0
[0.5.0]: https://github.com/giddy-elysium/home-comic-system/compare/v0.4.0...v0.5.0
[0.4.0]: https://github.com/giddy-elysium/home-comic-system/compare/v0.3.0...v0.4.0
[0.3.0]: https://github.com/giddy-elysium/home-comic-system/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/giddy-elysium/home-comic-system/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/giddy-elysium/home-comic-system/releases/tag/v0.1.0
