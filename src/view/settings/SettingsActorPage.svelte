<script lang="ts">
    import { getContext } from "svelte";

    import Checkbox from "#view/snippets/Checkbox.svelte";
    import FieldWrapper from "#view/snippets/FieldWrapper.svelte";
    import RadioGroup from "#view/snippets/RadioGroup.svelte";
    import Section from "#view/snippets/Section.svelte";

    type Props = {
        reload?: boolean;
    };

    let { reload = $bindable() }: Props = $props();

    let settings: Record<string, { data: any; value: any }> =
        getContext("settings");
    let updates: Map<string, any> = getContext("updates");

    const isGM = game.user!.isGM;

    let skillListFlowDirectionChoices =
        settings.skillListFlowDirection.data.choices;
    const npcSheetViewChoices = settings.npcSheetView.data.choices;

    // Stores
    let trackCurrency = $derived(settings.currencyWeight.value);
    let randomHP = $derived(settings.randomizeNPCHitPoints.value);
    let automateTokenSize = $derived(
        settings.automatePrototypeTokenSize.value,
    );
    let blindDeathSaves = $derived(settings.blindDeathSaves.value);
    let hideActionList = $derived(settings.collapseActionList.value);
    let hideDeleteDialog = $derived(settings.hideDeleteConfirmation.value);
    let hideCompendiumSelection = $derived(
        settings.hideActorCompendiumSelectionDialog.value,
    );
    let rightClickConfig = $derived(settings.itemRightClickConfigure.value);
    let showRowButtons = $derived(settings.showRowButtons.value);
    let switchViews = $derived(settings.switchViewsAutomatically.value);
    let npcTwoColumns = $derived(settings.npcTwoColumns.value);
    let npcSheetView = $derived(settings.npcSheetView.value);
    let selectedNpcSheetView = $derived(
        updates.get("npcSheetView") ?? npcSheetView ?? "compact",
    );

    let reverseAlt = $derived(settings.reverseAltBehavior.value);
    let reverseInitAlt = $derived(
        settings.reverseInitiativeAltBehavior.value,
    );
    let skillListFlowDirection = $derived(
        settings.skillListFlowDirection.value,
    );
    let useNPCPassive = $derived(
        settings.useNPCExpertisePassiveRulesForCharacters.value,
    );

    let selectedSkillListFlowDirection = $derived(
        updates.get("skillListFlowDirection") ?? skillListFlowDirection,
    );

    let consumeSupplyByDefault = $derived(
        settings.consumeSupplyByDefault.value,
    );

    const droppedObjectEquippedStateChoices =
        settings.droppedObjectEquippedState.data.choices;
    let droppedObjectEquippedState = $derived(
        settings.droppedObjectEquippedState.value,
    );
    let selectedDroppedObjectEquippedState = $derived(
        updates.get("droppedObjectEquippedState") ??
            droppedObjectEquippedState ??
            "itemDefined",
    );
</script>

<section class="a5e-page-wrapper a5e-page-wrapper--scrollable">
    {#if isGM}
        <Section
            heading="A5E.settings.sectionHeader.actorBehavior"
            --a5e-section-body-gap="0.5rem"
        >
            {#if isGM}
                <FieldWrapper
                    hint="A5E.settings.hints.automatePrototypeTokenSize"
                >
                    <Checkbox
                        label="A5E.settings.automatePrototypeTokenSize"
                        checked={updates.get("automatePrototypeTokenSize") ??
                            automateTokenSize}
                        onUpdateSelection={(detail) => {
                            updates.set("automatePrototypeTokenSize", detail);
                        }}
                    />
                </FieldWrapper>
            {/if}

            {#if isGM}
                <FieldWrapper hint="A5E.settings.hints.blindDeathSaves">
                    <Checkbox
                        label="A5E.settings.blindDeathSaves"
                        checked={updates.get("blindDeathSaves") ??
                            blindDeathSaves}
                        onUpdateSelection={(detail) => {
                            updates.set("blindDeathSaves", detail);
                            reload = true;
                        }}
                    />
                </FieldWrapper>
            {/if}

            {#if isGM}
                <FieldWrapper hint="A5E.settings.hints.trackCurrencyWeight">
                    <Checkbox
                        label="A5E.settings.trackCurrencyWeight"
                        checked={updates.get("currencyWeight") ??
                            trackCurrency ??
                            false}
                        onUpdateSelection={(detail) => {
                            updates.set("currencyWeight", detail);
                        }}
                    />
                </FieldWrapper>
            {/if}

            {#if isGM}
                <FieldWrapper hint="A5E.settings.hints.randomizeNPCHitPoints">
                    <Checkbox
                        label="A5E.settings.randomizeNPCHitPoints"
                        checked={updates.get("randomizeNPCHitPoints") ??
                            randomHP ??
                            false}
                        onUpdateSelection={(detail) => {
                            updates.set("randomizeNPCHitPoints", detail);
                        }}
                    />
                </FieldWrapper>
            {/if}

            {#if isGM}
                <FieldWrapper
                    hint="A5E.settings.hints.useNPCExpertisePassiveRulesForCharacters"
                >
                    <Checkbox
                        label="A5E.settings.useNPCExpertisePassiveRulesForCharacters"
                        checked={updates.get(
                            "useNPCExpertisePassiveRulesForCharacters",
                        ) ??
                            useNPCPassive ??
                            false}
                        onUpdateSelection={(detail) => {
                            updates.set(
                                "useNPCExpertisePassiveRulesForCharacters",
                                detail,
                            );
                            reload = true;
                        }}
                    />
                </FieldWrapper>
            {/if}

            {#if isGM}
                <FieldWrapper
                    hint="Select consume supply by default on actor rest dialog."
                    ,
                >
                    <Checkbox
                        label="Consume Supply By Default"
                        checked={updates.get("consumeSupplyByDefault") ??
                            consumeSupplyByDefault ??
                            false}
                        onUpdateSelection={(detail) => {
                            updates.set("consumeSupplyByDefault", detail);
                        }}
                    />
                </FieldWrapper>
            {/if}

            <RadioGroup
                heading="A5E.settings.droppedObjectEquippedState"
                options={Object.entries(droppedObjectEquippedStateChoices)}
                selected={selectedDroppedObjectEquippedState}
                onUpdateSelection={(detail) => {
                    updates.set("droppedObjectEquippedState", detail);
                    selectedDroppedObjectEquippedState = detail;
                }}
            />
        </Section>
    {/if}

    <Section
        heading="A5E.settings.sectionHeader.sheetSettings"
        --a5e-section-body-gap="0.5rem"
    >
        <FieldWrapper hint="A5E.settings.hints.showRowButtons">
            <Checkbox
                label="A5E.settings.showRowButtons"
                checked={updates.get("showRowButtons") ??
                    showRowButtons ??
                    true}
                onUpdateSelection={(detail) =>
                    updates.set("showRowButtons", detail)}
            />
        </FieldWrapper>

        <FieldWrapper hint="A5E.settings.hints.switchViewsAutomatically">
            <Checkbox
                label="A5E.settings.switchViewsAutomatically"
                checked={updates.get("switchViewsAutomatically") ??
                    switchViews ??
                    true}
                onUpdateSelection={(detail) =>
                    updates.set("switchViewsAutomatically", detail)}
            />
        </FieldWrapper>

        <RadioGroup
            heading="A5E.settings.npcSheetView"
            hint="A5E.settings.hints.npcSheetView"
            options={Object.entries(npcSheetViewChoices)}
            selected={selectedNpcSheetView}
            onUpdateSelection={(detail) => {
                updates.set("npcSheetView", detail);
                selectedNpcSheetView = detail;
            }}
        />

        <FieldWrapper hint="A5E.settings.hints.npcTwoColumns">
            <Checkbox
                label="A5E.settings.npcTwoColumns"
                checked={updates.get("npcTwoColumns") ?? npcTwoColumns ?? true}
                onUpdateSelection={(detail) =>
                    updates.set("npcTwoColumns", detail)}
            />
        </FieldWrapper>

        <FieldWrapper hint="A5E.settings.hints.collapseActionList">
            <Checkbox
                label="A5E.settings.collapseActionList"
                checked={updates.get("collapseActionList") ??
                    hideActionList ??
                    false}
                onUpdateSelection={(detail) =>
                    updates.set("collapseActionList", detail)}
            />
        </FieldWrapper>

        <FieldWrapper hint="A5E.settings.hints.hideDeletionConfirmationDialog">
            <Checkbox
                label="A5E.settings.hideDeletionConfirmationDialog"
                checked={updates.get("hideDeleteConfirmation") ??
                    hideDeleteDialog ??
                    false}
                onUpdateSelection={(detail) =>
                    updates.set("hideDeleteConfirmation", detail)}
            />
        </FieldWrapper>

        <FieldWrapper
            hint="A5E.settings.hints.hideActorCompendiumSelectionDialog"
        >
            <Checkbox
                label="A5E.settings.hideActorCompendiumSelectionDialog"
                checked={updates.get("hideActorCompendiumSelectionDialog") ??
                    hideCompendiumSelection ??
                    false}
                onUpdateSelection={(detail) =>
                    updates.set("hideActorCompendiumSelectionDialog", detail)}
            />
        </FieldWrapper>

        <FieldWrapper hint="A5E.settings.hints.itemRightClickConfigure">
            <Checkbox
                label="A5E.settings.itemRightClickConfigure"
                checked={updates.get("itemRightClickConfigure") ??
                    rightClickConfig ??
                    false}
                onUpdateSelection={(detail) =>
                    updates.set("itemRightClickConfigure", detail)}
            />
        </FieldWrapper>

        <FieldWrapper hint="A5E.settings.hints.reverseAltBehavior">
            <Checkbox
                label="A5E.settings.reverseAltBehavior"
                checked={updates.get("reverseAltBehavior") ??
                    reverseAlt ??
                    false}
                onUpdateSelection={(detail) =>
                    updates.set("reverseAltBehavior", detail)}
            />
        </FieldWrapper>

        <FieldWrapper hint="A5E.settings.hints.reverseInitiativeAltBehavior">
            <Checkbox
                label="A5E.settings.reverseInitiativeAltBehavior"
                checked={updates.get("reverseInitiativeAltBehavior") ??
                    reverseInitAlt ??
                    false}
                onUpdateSelection={(detail) =>
                    updates.set("reverseInitiativeAltBehavior", detail)}
            />
        </FieldWrapper>

        <RadioGroup
            heading="A5E.settings.skillListFlowDirection"
            hint="A5E.settings.hints.skillListFlowDirection"
            options={Object.entries(skillListFlowDirectionChoices)}
            selected={selectedSkillListFlowDirection}
            onUpdateSelection={(detail) => {
                updates.set("skillListFlowDirection", detail);
                selectedSkillListFlowDirection = detail;
                reload = true;
            }}
        />
    </Section>
</section>
