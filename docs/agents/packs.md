# Packs

`packs/` holds the compendium source JSON, `public/packs/` the built databases, `dist/packs/` the copy Foundry reads.

## Commands

- `npm run validation -- --dry-run` checks the source packs. Without `--dry-run` it writes fixes into `packs/`. It skips dnd5e and Actor packs (`build/validation/shared/findSkipFlag.mjs`).
- `npm run build:compendia` writes `public/packs/` and also rewrites the source JSON in `packs/`: it assigns missing `_id`s, cleans every document, rewrites only the source files whose content changed, and updates `packs/ids.json`. To see the result in Foundry, stop Foundry, back up `dist/packs/`, copy `public/packs/` over it, start Foundry.
- `npm run migrate-packs` is for releases. Run it to test a migration, then revert `packs/`.

## Type check

`npm run type-check:new` is the PR check. It runs two checks and fails only on errors missing from their baselines:

- `.ts` files, with `tsc` against `build/typeErrorBaseline.txt`.
- `.svelte` files, with `svelte-check` against `build/svelteErrorBaseline.txt`. `tsconfig.json` sets `contentMappers` (`@sveltejs/ts-content-mapper`), so TypeScript 7.1 can read Svelte files. That is why `tsc` needs `--runExternalCode`. `svelte-check` does the `.svelte` check, the checker the Svelte project ships; `tsc` also reports `.svelte` errors through the mapper, and the check drops them so each file type has one checker and one baseline.

`npm run type-check` runs `tsc` alone and prints every error, `.svelte` included, with no baseline.

Fix new errors in the code. `npm run type-check:update` rewrites both baselines and would hide them.
