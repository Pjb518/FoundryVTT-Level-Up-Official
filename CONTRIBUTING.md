# Contributing

How to set up the Level Up: A5e system, and what your change needs to pass.

## Setup

You need Node 24 (the version CI uses) and a Foundry VTT install.

1. Clone the repository and run `npm ci`. This also installs the git hook.
2. Run `npm run build`. The output goes to `dist/`.
3. Link `dist/` into Foundry's systems folder under the name `a5e`:

   ```sh
   ln -s /path/to/repo/dist /path/to/foundry/Data/systems/a5e
   ```

4. Start Foundry on port 30000, then run `npm run dev`. The dev server opens on port 30001 and reloads as you edit.

`npm run build` also rewrites source files in `packs/`. If you only changed code, use `npm run build:system`, which leaves them alone.

## Before you push

```sh
npm run check
```

It runs the format check, lint, both type checks and pack validation (as a dry run). A pre-push hook runs the same command, and so does the pull request workflow.

### Formatting

[oxfmt](https://oxc.rs/docs/guide/usage/formatter) formats TypeScript, JavaScript, JSON and SCSS.

```sh
npx oxfmt --write <files>   # format the files you touched
npm run format:check        # list unformatted files
```

Edit `.svelte` files by hand in their existing style, and don't reformat a whole file.

Editor settings for VS Code and Zed are in the repository.

### Linting

| Tool | What it lints |
| --- | --- |
| oxlint (type-aware) | TypeScript and JavaScript in `src/` |
| Biome | `.svelte` files, and JSON outside `packs/` |
| Stylelint | SCSS files and Svelte style blocks |

`npm run lint` runs all three, and `npm run lint-fix` applies the automatic fixes. [ADR 0003](docs/adr/0003-lint-and-format-tools.md) explains why there is more than one.

### Type checking

```sh
npm run type-check:new   # fail only on new errors
npm run type-check       # print every error
```

`.ts` files are checked with `tsc`, `.svelte` files with `svelte-check`.

### Baselines

The codebase has known type errors and unawaited promises. They are recorded in these files, and the checks fail only on findings that are not listed:

- `build/typeErrorBaseline.txt`
- `build/svelteErrorBaseline.txt`
- `build/lintBaseline.txt`

Fix new errors in your code. Don't update a baseline to get a check to pass.

## Packs

| Folder | Contents |
| --- | --- |
| `packs/` | Compendium source JSON |
| `public/packs/` | Built databases |
| `dist/packs/` | The copy Foundry reads |

- `npm run validation -- --dry-run` checks the source packs. Without `--dry-run`, it writes fixes into `packs/`.
- `npm run build:compendia` builds `public/packs/` and also updates the source JSON and `packs/ids.json`. To see the result in Foundry, stop Foundry, back up `dist/packs/`, copy `public/packs/` over it, and start Foundry again.
- `npm run migrate-packs` is for releases. Keep its output out of feature changes.

More detail is in [docs/agents/packs.md](docs/agents/packs.md).

## Code style

Read [CODING_STANDARDS.md](CODING_STANDARDS.md) before writing code. It covers comments, file layout, Svelte script order, style variables and formatting.
