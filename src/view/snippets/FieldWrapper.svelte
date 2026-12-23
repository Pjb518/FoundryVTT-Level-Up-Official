<script lang="ts">

  type Props = {
    buttons?: Record<string, any>[];
    heading?: string;
    headingTooltip?: string;
    headingTooltipDirection?: string;
    hint?: string;
    showWarning?: boolean;
    warning?: string;
    children?: any;
  };

  let {
    buttons = [],
    heading = "",
    headingTooltip = "",
    headingTooltipDirection = "UP",
    hint = "",
    showWarning = false,
    warning = "",
    children,
  }: Props = $props();
</script>

<section class="a5e-field-wrapper">
  {#if heading}
    <header class="a5e-field-wrapper__header">
      <h3
        class="a5e-field-wrapper__heading"
        data-tooltip={headingTooltip}
        data-tooltip-direction={headingTooltipDirection}
      >
        {_loc(heading)}
      </h3>

      {#if buttons.length}
        <div class="a5e-field-wrapper__header-button-wrapper">
          {#each buttons as { classes, display, handler, label, htmlString, tooltip }}
            {#if display ?? true}
              <button
                type="button"
                class={`a5e-button a5e-field-wrapper__header-button ${classes}`}
                onclick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  handler();
                }}
                data-tooltip={tooltip}
                data-tooltip-direction="UP"
              >
                {#if htmlString}
                  {@html htmlString}
                {:else}
                  {_loc(label ?? "")}
                {/if}
              </button>
            {/if}
          {/each}
        </div>
      {/if}
    </header>
  {/if}

  {@render children?.()}

  {#if hint}
    <small class="a5e-field-wrapper__hint">{_loc(hint)}</small>
  {/if}

  {#if showWarning}
    <small class="a5e-field-wrapper__warning">
      <i class="icon fa-solid fa-circle-exclamation"> </i>
      {_loc(warning)}
    </small>
  {/if}
</section>
