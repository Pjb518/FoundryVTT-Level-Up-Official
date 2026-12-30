import { actorSheetTempSettings } from '#stores/ActorSheetTempSettingsStore.svelte.ts';

/** Opens a page of an actor's open sheet. */
function openPage(actor: any, page: string): void {
	actorSheetTempSettings[actor.uuid].currentTab = page;
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { openPage };
