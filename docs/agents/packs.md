# Packs

`packs/` holds the compendium source JSON, `public/packs/` the built databases, `dist/packs/` the copy Foundry reads.

## Commands

- `npm run validation -- --dry-run` checks the source packs. Without `--dry-run` it writes fixes into `packs/`. It skips dnd5e and Actor packs (`build/validation/shared/findSkipFlag.mjs`).
- `npm run build:compendia` writes `public/packs/` only. To see the result in Foundry, stop Foundry, back up `dist/packs/`, copy `public/packs/` over it, start Foundry.
- `npm run migrate-packs` is for releases. Run it to test a migration, then revert `packs/`.

## Type check

`npm run type-check:new` fails only on errors missing from the baseline. Fix new errors in the code; `type-check:update` rewrites the baseline and would hide them.
