# Contributing

## Workflow

1. Create a branch from `main`.
2. Make the change, and add an entry under `Unreleased` in [CHANGELOG.md](../CHANGELOG.md).
3. Run `npm run format`, then `npm run lint`, `npm run typecheck`, `npm run test:coverage`, `npm run build` and `npm run test:pages`. Coverage must stay at or above 90% of lines, 85% of branches and 90% of functions. Tests live in `tests/` and use temporary databases, never `data/collection.db`. Component tests render each component and check it with axe, the accessibility engine Lighthouse uses. Page tests in `e2e/` do the same for every page in Chrome, in light and dark, and click through the four Page Map flows.
4. Open a pull request, and link its issue with `Closes #123`. CI runs the same checks as the `build` job, and the `check` job checks the pull request title.
5. Squash-merge once CI passes. `build` and `check` are required checks: GitHub blocks the merge until both pass. The pull request title becomes the commit message on `main`.

## Tests

A change isn't done until it brings the tests for what it changes:

| The change                                                                                              | Tests it adds                                                                                                                                                                                                         | Where                                        |
| ------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------- |
| Logic in `src/lib`                                                                                      | Unit tests, including bad input                                                                                                                                                                                       | `tests/`                                     |
| A database table, column or migration                                                                   | Tests against a temporary database, including upgrading a copy of the previous version's data                                                                                                                         | `tests/`                                     |
| A server action or an `/api` route                                                                      | Its input and output as zod schemas in `src/lib/api/contracts.ts`, and a route's entry in `src/lib/api/openapi.ts`. Tests that it saves or returns the right thing and rejects invalid input. Then `npm run docs:api` | `tests/api.test.ts`, `tests/actions.test.ts` |
| A shared component                                                                                      | What it does and how it is announced, checked with axe                                                                                                                                                                | `tests/components.test.tsx`                  |
| A page                                                                                                  | Add its URL to the page checks                                                                                                                                                                                        | `e2e/accessibility.spec.ts`                  |
| A step in one of the [Page Map](https://github.com/giddy-elysium/home-comic-system/wiki/Page-Map) flows | Update the journey                                                                                                                                                                                                    | `e2e/journeys.spec.ts`                       |

## Formatting

[Prettier](https://prettier.io/) formats every file, and sorts Tailwind classes. `npm run format` formats the project, and CI runs `npm run format:check`, which fails and names each file that isn't formatted. Migrations, the seed catalogue, `docs/openapi.json` and the lock file are left as their tools write them (`.prettierignore`). `.editorconfig` and `.gitattributes` keep files in UTF-8 with LF line endings.

A commit that only reformats goes in `.git-blame-ignore-revs`, so blame shows who really wrote each line. GitHub reads the file. Locally, run this once:

```bash
git config blame.ignoreRevsFile .git-blame-ignore-revs
```

## Dependencies

CI fails when `npm ci` prints a deprecated package or an install script that `allowScripts` doesn't cover, and its summary names each one. To check locally:

```bash
npm ci > install-output.txt 2>&1
npm run check:install -- install-output.txt
```

Fix the warning by upgrading, replacing or overriding the package, or by adding the install script to `allowScripts`. If it can't be fixed yet, add it to `allowedWarnings` in [install-warnings.json](../install-warnings.json) with its `kind` (`deprecated` or `install-script`), the `package` name, a `reason` and the `issue` that tracks it, such as `#123`. CI then passes and shows the warning with its reason.

## Issues

New issues use the **Plan a change** form, which asks for the user story, problem, scope, acceptance criteria and verification. Check the [roadmap](https://github.com/giddy-elysium/home-comic-system/wiki/Roadmap) first, and extend an existing issue when it already covers the outcome.

## Pull request titles and commit messages

Titles and commit messages start with one of the six [Keep a Changelog](https://keepachangelog.com/en/2.0.0/) change types:

| Type         | Use for                            |
| ------------ | ---------------------------------- |
| `Added`      | New features                       |
| `Changed`    | Changes to existing behaviour      |
| `Deprecated` | Features that will be removed soon |
| `Removed`    | Features that have been removed    |
| `Fixed`      | Bug fixes                          |
| `Security`   | Vulnerability fixes                |

For example: `Fixed: saved issue marks wiped on page load in dev mode`. When a change covers more than one type, use the main one in the title and list the others in the body.

## Changelog

[CHANGELOG.md](../CHANGELOG.md) follows [Keep a Changelog 2.0.0](https://keepachangelog.com/en/2.0.0/) and [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

- Write each entry for people using the app, not as a copy of the commit log.
- Mark breaking changes with **Breaking:**.

## Releasing

1. In `package.json`, set `version` to the new version.
2. In `CHANGELOG.md`:
   - rename `Unreleased` to `## [x.y.z] - YYYY-MM-DD`
   - add a new empty `Unreleased` section above it
   - update the comparison links at the bottom
3. Merge the release pull request.
4. Tag the release on `main`:

   ```bash
   git tag -a vx.y.z -m "x.y.z"
   git push origin vx.y.z
   ```

Pushing the tag creates a GitHub Release, using that version's changelog section as its notes.
