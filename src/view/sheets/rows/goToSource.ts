/** Opens the page that lists an item or Active Effect and brings its row into view. */
import { tick } from 'svelte';

import { actorSheetTempSettings } from '#stores/ActorSheetTempSettingsStore.svelte.ts';

const ITEM_PAGES: Record<string, string> = {
	object: 'inventory',
	maneuver: 'maneuvers',
	hacking: 'hacking',
	spell: 'spells',
};

/** Opens the document's sheet instead when no page shows a row for it. */
async function goToSource(sheet: any, actor: any, document: any): Promise<void> {
	const settings = actorSheetTempSettings[actor.uuid];
	const isEffect = document.documentName === 'ActiveEffect';
	const selector = isEffect
		? `[data-effect-uuid="${document.uuid}"]`
		: `[data-item-id="${document.id}"]`;

	if (isEffect) {
		settings.currentTab = 'effects';
		settings.currentEffectsTab = 'effects';
	} else {
		settings.currentTab = ITEM_PAGES[document.type] ?? 'features';
	}

	await tick();

	const row = sheet.element.querySelector(selector) as HTMLElement | null;
	if (!row) {
		document.sheet?.render(true);
		return;
	}

	row.scrollIntoView({ block: 'center' });
	row.querySelector<HTMLElement>('[data-row-toggle]')?.focus({ preventScroll: true });
}

export { goToSource };
