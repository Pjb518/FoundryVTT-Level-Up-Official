import { reorderEffect } from '#utils/sheets/effects/sortEffects.ts';
import { aimDrop, applyDrop } from '#utils/sheets/inventory/containers.ts';
import CharacterSheetComponent from '#view/sheets/character/CharacterSheet.svelte';
import LimitedWindow from '#view/sheets/shared/frame/LimitedWindow.svelte';

import ActorSheet, { type SheetDropContext } from './ActorSheet.svelte.ts';
import { addFavorite, FAVORITE_TYPES } from './addFavorite.ts';

/** Runs the reworked sheet of Characters and NPCs, with the old one's drag, drop and header. */
class CharacterSheet extends ActorSheet {
	static isNewSheet = true;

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

		// Moves a spell dropped on a book's tab into that book.
		const spellBook = (event.target as HTMLElement).closest<HTMLElement>('[data-spell-book]')
			?.dataset.spellBook;
		if (spellBook && item.type === 'spell') {
			if (!this.isEditable) return null;
			if (item.parent?.uuid !== this.actor.uuid)
				return drop({ ...context, spellBookId: spellBook });

			await item.update({ 'system.spellBook': spellBook } as any);
			return item;
		}

		// Ignores dragged Action rows on the Inventory.
		if (data.actionId && (event.target as HTMLElement).closest('.a5e-inventory__list')) {
			if (item.parent?.uuid === this.actor.uuid) return null;
		}

		if (!context.favorite || !this.isEditable || !FAVORITE_TYPES.includes(item.type)) {
			return drop(context);
		}

		// Keeps a new item out of the container it was dropped on.
		return addFavorite(this.actor, event, item, () => drop({ ...context, containerId: undefined }));
	}

	/** Reorders an effect dropped on a row of its own group, while the list shows its own order. */
	override async _onDropActiveEffect(event: DragEvent, effect: any) {
		const own = [effect.parent, effect.parent?.parent].includes(this.actor);
		const row = (event.target as HTMLElement).closest<HTMLElement>('[data-effect-uuid]');
		if (!own || !row || !this.isEditable) return super._onDropActiveEffect(event, effect);
		if (row.closest('[data-sorted]')) return null;

		const rows = [
			...row.parentElement!.querySelectorAll<HTMLElement>(':scope > [data-effect-uuid]'),
		];
		const uuids = rows.map((r) => r.dataset.effectUuid!);
		const from = uuids.indexOf(effect.uuid);
		const to = uuids.indexOf(row.dataset.effectUuid!);
		if (from < 0) return null;

		const siblings = uuids.map((uuid) => fromUuidSync(uuid));
		await reorderEffect(effect, siblings[to], siblings, from > to);
		return null;
	}

	/** Moves Objects in and out of containers on the Inventory, by where they are dropped. */
	override _onSortItem(event, item) {
		const list = (event.target as HTMLElement).closest('.a5e-inventory__list');
		if (!list || item.type !== 'object') return super._onSortItem(event, item);

		const source = this.actor.items.get(item.id);
		const aim = aimDrop(event, this.actor, source);
		if (aim) void applyDrop(this.actor, source, aim);
		return undefined;
	}
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export default CharacterSheet;
