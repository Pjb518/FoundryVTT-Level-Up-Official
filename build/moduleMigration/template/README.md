# Module migration template

Copy `migration.template.json` into the root of the module zip as `migration.json`, fill it in, put the zip in `build/module-imports/`, then run:

```
npm run migrate-module
npm run migrate-module -- <zip name>     # when more than one zip is waiting
npm run migrate-module -- --dry-run      # report only, writes nothing
```

The migration is refused while `migration.json` is missing, empty, unchanged from the template, or has a required field left empty or set to `"TODO"`.

## Fields

| Field | Required | Meaning |
|---|---|---|
| `productKey` | yes | camelCase key for the new entry in `products` in `src/config/premiumContent/data.ts`, e.g. `singleClassSynergyArcanePower`. Becomes `system.source` on every migrated document. Must not exist yet. |
| `title` | no | Product title. Empty uses `title` from `module.json`. |
| `abbreviation` | yes | Short label, e.g. `SCS:AP`. |
| `publisher` | yes, unless `newPublisher` | An existing key of `publishers` in `data.ts`. |
| `newPublisher` | no | `{ "key": "camelCaseKey", "label": "Display Name" }` to add a publisher. |
| `productLine` | yes, unless `newProductLine` | An existing key of `productLines` in `data.ts`. |
| `newProductLine` | no | `{ "key": "camelCaseKey", "label": "Display Name" }` to add a product line. |
| `category` | yes | `premium`, `content` or `utility`. |
| `isAffiliate` | no | Written as `affiliate`. |
| `url` | no | Store page. Empty uses `url` from `module.json`. |
| `moduleName` | no | The module id. Empty uses `id` from `module.json`. |
| `isModuleDeprecated` | no | Written as `moduleDeprecated`. Defaults to `true`, since the content now lives in the system. |
| `shouldIncludeAssets` | no | `true` copies the module's images into `public/assets/` and points the documents at `systems/a5e/assets/…`. `false` leaves the paths and lists them as warnings. |
| `configPathOverrides` | no | `{ "<CONFIG.A5E path from index.js>": "<path to use instead>" \| null }`. Redirects an index.js change, e.g. `"weapons.exoticWeapons": "weapons.exotic"` puts new weapons in the existing exotic category, and `null` skips the change. Applies to everything below the path too. |
| `classFolderOverrides` | no | `{ "<class slug or class name>": "<folderName>" }` when the camelCase folder name for a new class is wrong. |
| `placementOverrides` | no | `{ "<module uuid>": "<pack folder path>" }`, e.g. `"classFeatures/ranger/baseFeatures"`, for documents the tool cannot place by itself. |
| `duplicateDecisions` | no | `{ "<module uuid>": "existing" \| "new" \| "overwrite" }` to answer duplicate prompts ahead of time. |

## Duplicates

When a module document has the same pack, type and name as a system document, the tool asks what to do:

- **existing**: skip it, and point every link and grant at the system document.
- **new**: import it as a separate document.
- **overwrite**: replace the system file's content, keeping its `_id`.

Class features and archetypes count as duplicates only within the same class folder, so generic names such as `Ability Score Improvement` are not matched against other classes. For other packs, any same-named document in the pack counts. A preset in `duplicateDecisions` uses the first match. Without a terminal, unanswered duplicates stop the run and list their UUIDs for `duplicateDecisions`.

## Report

The report is printed and saved to `build/reports/module-migration-<module id>.json`. Validator errors mean the run exits with code 1. The files are still written, so fix the listed documents and run `npm run validation -- --files-from build/reports/validation-targets.json` again to check just the migrated files. Validation also fixes some issues by itself (see `build/validation/README.md`); when it does, the compendia are built again so the packs include the fixes.
