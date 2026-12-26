import CharacterSheetComponent from '#view/sheets/character/CharacterSheet.svelte';
import LimitedWindow from '#view/sheets/frame/LimitedWindow.svelte';

import ActorSheet, { type SheetDropContext } from './ActorSheet.svelte.ts';
import { addFavorite, FAVORITE_TYPES } from './addFavorite.ts';

/** The reworked Character sheet. It shares drag, drop and header behavior with the old one. */
export default class CharacterSheet extends ActorSheet {
	static override rootComponent = CharacterSheetComponent;
	static override limitedComponent = LimitedWindow;

	static override DEFAULT_OPTIONS = {
		...ActorSheet.DEFAULT_OPTIONS,
		classes: ['actor', 'a5e-sheet', 'a5e-sheet--actor', 'a5e-framed-sheet'],
	};

	override async _onDropItem(
		event: DragEvent,
		item: Item.Implementation,
		data: Record<string, unknown>,
		context: SheetDropContext,
	) {
		const drop = (dropContext: SheetDropContext) =>
			super._onDropItem(event, item, data, dropContext);

		if (!context.favorite || !this.isEditable || !FAVORITE_TYPES.includes(item.type)) {
			return drop(context);
		}

		// A new item never goes into the container it was dropped on.
		return addFavorite(this.actor, event, item, () => drop({ ...context, containerId: undefined }));
	}
}
