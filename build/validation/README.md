# Pack validation

```
npm run validation
npm run validation -- --dry-run                          # report only, writes nothing
npm run validation -- packs/feats                        # one pack folder
npm run validation -- packs/feats/battle-master.json     # one file
npm run validation -- build/module-imports/my-module.zip # a module zip
npm run validation -- path/to/my-module                  # an unzipped module folder
npm run validation -- path/to/exported-json              # any folder of document JSON files
npm run validation -- --files-from list.json             # a JSON array of project file paths
```

With no target, it checks every pack document in `packs/`. Any number of targets can be given:

- **Files or folders inside `packs/`** are checked and fixed in place. Links are still resolved against every pack.
- **A module zip or module folder** (one holding `module.json`, directly or one folder down) has its LevelDB packs read and run through the system migrations, as `npm run migrate-module` does. Links between the module's own documents are not checked.
- **Any other folder** is read as document JSON files.

Modules and outside folders are never written to, so a run that includes one is always a dry run. The checks that need a document to sit in a system pack (`ids`, `documentLocation`) skip them.

`npm run migrate-module` passes `--files-from build/reports/validation-targets.json` so only the files it wrote are checked.

It prints the findings grouped by pack and file, and saves them to `build/reports/validation-report.json`. The unfixed findings are also written to `build/reports/validation-open-issues.md`, grouped by pack, then rule, then file, smallest group first. Errors make the run exit with code 1.

`dnd5e-*` packs and Actor packs are skipped (see `shared/findSkipFlag.mjs`).

`migration-version-outdated` warns about an Item or Actor document whose stamp differs from the newest one in `packs/`. It stays quiet until the packs have been migrated past 0.027. `npm run migrate-packs` fixes it.

`image-placeholder` warnings are turned off by `checks/images/shouldWarnAboutPlaceholderImages.mjs`. Its fix, copying an item's image to its actions and effects, still runs.

## Fixes

Some issues are fixed in the pack files and reported as `[FIXED]` (or `[FIXABLE]` in a dry run):

| Rule | Fix |
|---|---|
| `feat-synergy-missing` | A `first` synergy feat with no `synergy` gets its own name. |
| `feat-asi-missing` | A feat with an ability grant and no `asi` gets the grant's base and option abilities, unless they include Intelligence, Wisdom and Charisma. |
| `image-placeholder` | An action or effect using `icons/svg/item-bag.svg` gets its item's image, when the item has a real one. |
| `maneuver-exertion-mismatch` | A maneuver's exertion consumer is set to its `exertionCost`. |
| `spell-action-generic-name` | A spell action named `Cast Spell` is renamed to the spell's name. |
| `spell-link-label-case` | A spell link label is title-cased, matching the spell's own name when the label is that name. |
| `spell-link-italic` | Italics wrapping only spell links are removed. Italics that also hold other words are flagged as a warning instead. |

## Layout

- `validatePacks.mjs`: the entry point.
- `runChecks.mjs`: runs every check in `checks/allChecks.mjs` on every selected document.
- `targets/`: turns command-line targets into the pack files and outside documents to check.
- `checks/`: one folder per area. A check takes `(doc, context)` and returns findings: `{ severity, rule, path, message, snippet? }`, where severity is `error`, `warn` or `fixed`. A check that fixes an issue changes `doc` and returns a `fixed` finding.
- `shared/`: reading packs, config keys and `ids.json` into the context.
- `fix/`: writing fixed documents.
- `report/`: printing and saving the report.
