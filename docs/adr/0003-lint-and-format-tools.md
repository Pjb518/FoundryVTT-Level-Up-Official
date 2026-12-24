# Linting and formatting are split across four tools

Code is linted by oxlint (type-aware, with oxlint-tsgolint), formatted by oxfmt, JSON and `.svelte` files are linted by Biome and SCSS by Stylelint. No single tool covered all of it: oxlint does not lint JSON, SCSS or Svelte markup, and Biome does not lint the `<style lang="scss">` blocks in Svelte components, where many of our styles live. `packs/` is neither linted nor formatted, because formatting would rewrite thousands of files.

## Considered options

- **Biome only.** We did this, and dropped it because Svelte style blocks went unlinted, and its type-aware rules found fewer problems in a trial (81 floating promises against 184).
- **Biome for SCSS too.** Rejected: one tool fewer, but no linting of Svelte style blocks.
