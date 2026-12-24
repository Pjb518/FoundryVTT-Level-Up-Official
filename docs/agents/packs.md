# Packs

`packs/` holds the compendium source JSON, `public/packs/` the built databases, `dist/packs/` the copy Foundry reads.

## Commands

- `npm run validation -- --dry-run` checks the source packs. Without `--dry-run` it writes fixes into `packs/`. It skips dnd5e and Actor packs (`build/validation/shared/findSkipFlag.mjs`).
- `npm run build:compendia` writes `public/packs/` and also rewrites the source JSON in `packs/`: it assigns missing `_id`s, cleans every document, rewrites only the source files whose content changed, and updates `packs/ids.json`. To see the result in Foundry, stop Foundry, back up `dist/packs/`, copy `public/packs/` over it, start Foundry.
- `npm run migrate-packs` is for releases. Run it to test a migration, then revert `packs/`.

## Type check

`npm run check` is the PR check, and the pre-push hook runs it too, except in CI (`CI` set), where the release workflow pushes its changelog commit. It runs the format check, lint, both type checks and pack validation as a dry run.

`npm run type-check:new` runs two checks and fails only on errors missing from their baselines:

- `.ts` files, with `tsc` against `build/typeErrorBaseline.txt`.
- `.svelte` files, with `svelte-check` against `build/svelteErrorBaseline.txt`. `tsconfig.json` sets `contentMappers` (`@sveltejs/ts-content-mapper`), so TypeScript 7.1 can read Svelte files. That is why `tsc` needs `--runExternalCode`. `svelte-check` does the `.svelte` check, the checker the Svelte project ships; `tsc` also reports `.svelte` errors through the mapper, and the check drops them so each file type has one checker and one baseline.

`npm run type-check` runs `tsc` alone and prints every error, `.svelte` included, with no baseline.

Fix new errors in the code. `npm run type-check:update` rewrites both baselines and would hide them.

## Lint and oxlint-tsgolint

`npm run lint` runs type-aware oxlint on `src/` (`build/checkLint.mjs`, which fails on any error except the promise findings in `build/lintBaseline.txt`, and prints warnings), Biome on `.svelte` files and JSON outside `packs/`, and Stylelint on SCSS files and Svelte style blocks.

`allowForKnownSafeCalls` allows un-awaited `render`, `close` and `maximize` only when the object has one type. On a union, such as `document.sheet`, the finding is reported.

`oxlint-tsgolint` is pinned to `~7.0.2009`. Do not upgrade it to 7.1.x: oxlint's type-aware rules refuse a tsconfig that has `contentMappers`, and 7.1.x rejects `contentMappers` until oxc-project/oxc#31011 ships. The 7.0.2009 backend reports one fewer `no-floating-promises` finding than 7.1.2000 (`src/managers/HitDiceManager.ts`, `applyHealing` without `await`), so the baseline counts come from 7.0.2009. Recheck the counts when the pin changes.
