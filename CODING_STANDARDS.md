# Coding standards

Apply these to the lines a change adds or edits. Older code that differs is not a finding.

## Architecture & Boundaries

- Validate at external boundaries. keep core domain logic and types explicit.
- Prefer small, composable modules and delete dead code/shims instead of leaving compatibility wrappers.

## Comments

- Comment only what the code can't say, usually why. This includes JSDoc on fields and methods.
- Keep them short and in plain words.
- Start with a verb ("Skips…", "Removes…") and keep it to one short line as complete sentences.
- Put a blank ` *` line between the summary sentence and any further detail.
- Join ideas with a comma or split them, without semicolons.

## Imports

Import through the `#` aliases in `package.json` (`#view/*`, `#dice/*`) in place of `../` paths. Same-folder `./` imports are fine.

## TypeScript file layout

In new or restructured files, order: implementation, helper functions, types, exports. Put a divider above the last two:

```ts
// ----------------------------------------------
// Types
// ----------------------------------------------

// ----------------------------------------------
// Exports
// ----------------------------------------------
```

## Svelte script order

Inside `<script>`: imports, types, functions, `const` and `let`, then `$state` and `$derived`.

## Styles

Use a5e's `--a5e-*` variables (defined under `src/scss/base/`) for fonts, colours, spacing and borders, in place of Foundry core variables such as `--font-sans` or `--font-size-14`. Variables local to a component are fine.

## Formatting

- Format touched `.ts`, `.js`, `.json` and `.scss` files with `npx oxfmt --write <files>`. `npm run format:check` lists files that are not formatted.
- Edit `.svelte` files by hand in their existing style. Reformatting a whole file is a finding.

## Packs

The release pack migration converts `packs/`. Its output stays out of feature changes. Deliberate hand edits are fine.
