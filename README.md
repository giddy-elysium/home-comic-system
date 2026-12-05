# Comic Collection Portal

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

Issue marks (owned / wanted) are saved in your browser's local storage, so they stay in the browser you marked them in.

### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the development server with hot reload |
| `npm run build` | Create a production build |
| `npm start` | Serve the production build (run `npm run build` first) |
| `npm run lint` | Check the code with ESLint |
| `npm run typecheck` | Check TypeScript types |

CI runs `lint`, `typecheck` and `build` on every pull request.

### Optional configuration

Copy `.env.example` to `.env.local` to override settings. The only setting today is `LEAGUE_IMPORT_USER_AGENT`, the name the League of Comic Geeks import sends when fetching a pull list. The default works, so you don't need this to run the app.

### Refreshing series data

Issue and cover data for the supported series is committed in `data/`. To re-download it from the publishers' sites:

```bash
node scripts/sync-series-data.mjs
```

## Current Direction

- one-screen collection portal with a darker developer-tool visual style
- full `New Mutants (2019-2022)` run loaded with primary covers
- issue-level status tracking for owned and wanted books
- groundwork for future collection sync and marketplace lookup

## Future Shape

- connect pull lists and owned collections from external sources
- identify missing issues across runs automatically
- link out to marketplaces to hunt for missing issues
- build a smarter collector dashboard around runs, gaps, and cover data

## License

This project is released under the MIT License.
