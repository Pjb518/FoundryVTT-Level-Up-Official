<script lang="ts">
  import ColorPicker from "svelte-awesome-color-picker";

  import Section from "#view/snippets/Section.svelte";

  import type { ThemeSettings } from "../../settings/ThemeSettings.svelte.ts";

  type Theme = ThemeSettings.Config["themes"][string];

  type Props = {
    config: ThemeSettings.Config;
    defaults: Theme;
    navigations: readonly string[];
    gradients: readonly string[];
    backgrounds: Record<string, string>;
    preview: (theme: any) => void;
  };

  /** Copies a theme into plain values the form can edit. */
  function toDraft(theme: any) {
    const { primaryColor, navigation, gradient, background } = theme;
    return { primaryColor: String(primaryColor), navigation, gradient, background };
  }

  /** Changes the draft and shows it, without saving. */
  function update(changes: Partial<typeof draft>) {
    Object.assign(draft, changes);
    preview(draft);
  }

  function browse() {
    new foundry.applications.apps.FilePicker.implementation({
      type: "image",
      current: draft.background,
      callback: (path: string) => update({ background: path }),
    }).render(true);
  }

  async function saveSettings() {
    await game.settings.set("a5e", "themeSettings", {
      currentTheme: currentThemeId,
      themes: {
        ...config.themes,
        [currentThemeId]: { ...draft },
      },
    } as any);

    console.log("A5E | Updated theme settings");
  }

  let { config, defaults, navigations, gradients, backgrounds, preview }: Props = $props();

  let currentThemeId = $derived(config.currentTheme ?? "default");

  let draft = $state(toDraft(config.themes[config.currentTheme ?? "default"]));

  let isOwnFile = $derived(
    !!draft.background && !Object.values(backgrounds).includes(draft.background),
  );
</script>

<main class="a5e-theme-sheet">
  <header class="a5e-theme-sheet__header">
    <h3>
      {_loc("A5E.themeSettings.currentTheme", { name: currentThemeId.capitalize() })}
    </h3>

    <button
      type="button"
      class="a5e-button a5e-button--transparent"
      aria-label={_loc("A5E.themeSettings.resetAll")}
      data-tooltip={_loc("A5E.themeSettings.resetAll")}
      data-tooltip-direction="UP"
      onclick={() => update(toDraft(defaults))}
    >
      <i class="fa-solid fa-arrow-rotate-left"></i>
    </button>
  </header>

  <div class="a5e-theme-sheet__settings">
    <Section heading="A5E.themeSettings.color">
      <div class="a5e-theme-sheet__colors__color">
        <ColorPicker
          label="{_loc('A5E.themeSettings.primaryColor')} [{draft.primaryColor}]"
          hex={draft.primaryColor}
          position="fixed"
          onInput={(event) => {
            if (event.hex) update({ primaryColor: event.hex });
          }}
        />

        <button
          type="button"
          class="a5e-button a5e-button--transparent"
          aria-label={_loc("A5E.themeSettings.resetColor")}
          data-tooltip={_loc("A5E.themeSettings.resetColor")}
          data-tooltip-direction="UP"
          onclick={() => update({ primaryColor: String(defaults.primaryColor) })}
        >
          <i class="fa-solid fa-arrow-rotate-left"></i>
        </button>
      </div>
    </Section>

    <Section heading="A5E.themeSettings.sheets">
      <label class="a5e-theme-sheet__field">
        <span>{_loc("A5E.themeSettings.navigation")}</span>
        <select
          value={draft.navigation}
          onchange={({ currentTarget }) => update({ navigation: currentTarget.value })}
        >
          {#each navigations as id (id)}
            <option value={id}>{_loc(`A5E.themeSettings.navigations.${id}`)}</option>
          {/each}
        </select>
      </label>

      <label class="a5e-theme-sheet__field">
        <span>{_loc("A5E.themeSettings.gradient")}</span>
        <select
          value={draft.gradient}
          onchange={({ currentTarget }) => update({ gradient: currentTarget.value })}
        >
          {#each gradients as id (id)}
            <option value={id}>{_loc(`A5E.themeSettings.gradients.${id}`)}</option>
          {/each}
        </select>
      </label>

      <label class="a5e-theme-sheet__field">
        <span>{_loc("A5E.themeSettings.background")}</span>
        <select
          value={draft.background}
          onchange={({ currentTarget }) => update({ background: currentTarget.value })}
        >
          <option value="">{_loc("A5E.themeSettings.backgrounds.none")}</option>
          {#each Object.entries(backgrounds) as [id, path] (id)}
            <option value={path}>{_loc(`A5E.themeSettings.backgrounds.${id}`)}</option>
          {/each}
          {#if isOwnFile}
            <option value={draft.background}>{_loc("A5E.themeSettings.backgrounds.own")}</option>
          {/if}
        </select>
      </label>

      <div class="a5e-theme-sheet__field">
        <span>{_loc("A5E.themeSettings.imageFile")}</span>
        <input
          type="text"
          aria-label={_loc("A5E.themeSettings.imageFile")}
          value={draft.background}
          onchange={({ currentTarget }) => update({ background: currentTarget.value.trim() })}
        />
        {#if game.user?.can("FILES_BROWSE")}
          <button
            type="button"
            class="a5e-button"
            aria-label={_loc("A5E.themeSettings.browse")}
            data-tooltip={_loc("A5E.themeSettings.browse")}
            onclick={browse}
          >
            <i class="fa-solid fa-file-image"></i>
          </button>
        {/if}
      </div>
    </Section>
  </div>

  <footer class="a5e-theme-sheet__footer">
    <button class="a5e-button" type="button" onclick={() => saveSettings()}>
      {_loc("A5E.themeSettings.save")}
    </button>
  </footer>
</main>

<style lang="scss">
  .a5e-theme-sheet {
    display: grid;
    grid-template-areas:
      "header"
      "settings"
      "footer";
    grid-template-rows: min-content minmax(0, 1fr) min-content;

    gap: var(--a5e-spacing-lg);
    height: 80vh;

    &__header {
      grid-area: header;

      display: flex;
      gap: var(--a5e-spacing-md);
    }

    &__settings {
      grid-area: settings;

      overflow-y: auto;
    }

    &__colors {
      &__color {
        display: flex;
        gap: var(--a5e-spacing-md);
        align-items: center;
      }
    }

    &__field {
      display: flex;
      gap: var(--a5e-spacing-md);
      align-items: center;
      margin-block-end: var(--a5e-spacing-md);

      > span {
        flex: 0 0 8rem;
      }

      input,
      select {
        flex: 1;
        min-width: 0;
      }

      button {
        flex: none;
        width: auto;
      }
    }

    &__footer {
      grid-area: footer;
    }
  }
</style>
