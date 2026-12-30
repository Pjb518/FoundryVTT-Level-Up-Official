import { actorSheetTempSettings } from '#stores/ActorSheetTempSettingsStore.svelte.ts';
import { showFull } from '#utils/sheets/npcView.ts';

/** Opens a page of an actor's open sheet, switching a compact NPC to Full. */
function openPage(actor: any, page: string): void {
	actorSheetTempSettings[actor.uuid].currentTab = page;
	if (actor.type === 'npc') showFull(actor);
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { openPage };
