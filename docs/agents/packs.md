# Packs

`packs/` holds the compendium source JSON, `public/packs/` the built databases, `dist/packs/` the copy Foundry reads.

## Commands

- `npm run validation -- --dry-run` checks the source packs. Without `--dry-run` it writes fixes into `packs/`. It skips dnd5e and Actor packs (`build/validation/shared/findSkipFlag.mjs`).
- `npm run build:compendia` writes `public/packs/` and also rewrites the source JSON in `packs/`: it assigns missing `_id`s, cleans every document, rewrites only the source files whose content changed, and updates `packs/ids.json`. To see the result in Foundry, stop Foundry, back up `dist/packs/`, copy `public/packs/` over it, start Foundry.
- `npm run migrate-packs` is for releases. Run it to test a migration, then revert `packs/`. It runs the migrations newer than each document's `system.migrationData.version` and stamps the latest one, a file that fails stays unchanged.

## Type check

`npm run check` is the PR check, and the pre-push hook runs it too, except in CI (`CI` set), where the release workflow pushes its changelog commit. It runs the format check, lint, both type checks and pack validation as a dry run.

`npm run type-check:new` runs two checks and fails only on findings missing from their baselines:

- `.ts` files, with `tsc` against `build/typeErrorBaseline.txt`.
- `.svelte` files, errors and compiler warnings, with `svelte-check` against `build/svelteErrorBaseline.txt`. `tsconfig.json` sets `contentMappers` (`@sveltejs/ts-content-mapper`), so TypeScript 7.1 can read Svelte files. That is why `tsc` needs `--runExternalCode`. `svelte-check` does the `.svelte` check, the checker the Svelte project ships; `tsc` also reports `.svelte` errors through the mapper, and the check drops them so each file type has one checker and one baseline.

`npm run type-check` runs `tsc` alone and prints every error, `.svelte` included, with no baseline.

Fix new errors and warnings in the code. This applies to the lint and syntax baselines too: `--update` (`npm run type-check:update` for types) only removes findings that are gone, and refuses to add any. Never add to a baseline by editing or deleting it. If a finding can't be fixed, ask the user.

## Lint and oxlint-tsgolint

`npm run lint` runs type-aware oxlint on `src/` (`build/checkLint.mjs`, which fails on any error except the promise findings in `build/lintBaseline.txt`, and prints warnings), the Svelte syntax check, the sheet folder check (`build/checkSheetFolders.mjs`), Biome on `.svelte` files and JSON outside `packs/`, and Stylelint on SCSS files and Svelte style blocks.

The Svelte syntax check (`build/checkSvelteSyntax.mjs`) rejects string-key context, `class:` and `use:` in the reworked sheet folders under `src/view/sheets/`. Uses from before the check are in `build/svelteSyntaxBaseline.txt`. After removing some, run it with `--update`.

`allowForKnownSafeCalls` allows un-awaited `render`, `close` and `maximize` only when the object has one type. On a union, such as `document.sheet`, the finding is reported.

`oxlint-tsgolint` is pinned to `~7.0.2009`. Do not upgrade it to 7.1.x: oxlint's type-aware rules refuse a tsconfig that has `contentMappers`, and 7.1.x rejects `contentMappers` until oxc-project/oxc#31011 ships. The 7.0.2009 backend reports one fewer `no-floating-promises` finding than 7.1.2000 (`src/managers/HitDiceManager.ts`, `applyHealing` without `await`), so the baseline counts come from 7.0.2009. Recheck the counts when the pin changes.
