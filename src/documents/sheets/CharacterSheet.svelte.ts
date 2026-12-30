import type { SheetView } from '#stores/sheetView.svelte.ts';
import { reorderEffect } from '#utils/sheets/effects/sortEffects.ts';
import { aimDrop, applyDrop } from '#utils/sheets/inventory/containers.ts';
import CharacterSheetComponent from '#view/sheets/character/CharacterSheet.svelte';
import LimitedWindow from '#view/sheets/shared/frame/LimitedWindow.svelte';

import ActorSheet, { type SheetDropContext } from './ActorSheet.svelte.ts';
import { addFavorite, FAVORITE_TYPES } from './addFavorite.ts';

/** Runs the reworked sheet of Characters, NPCs and Followers, with the old one's drag, drop and header. */
class CharacterSheet extends ActorSheet {
	static isNewSheet = true;

	static override rootComponent = CharacterSheetComponent;
	static override limitedComponent = LimitedWindow;

	static override DEFAULT_OPTIONS = {
		...ActorSheet.DEFAULT_OPTIONS,
		classes: ['actor', 'a5e-sheet', 'a5e-sheet--actor', 'a5e-framed-sheet'],
	};

	/** Holds the access the window was drawn for, to reopen it when that changes. */
	readonly shownPermission: number = (this.actor as any).permission;

	/** Holds the view an NPC's or Follower's window is sized for, and stays unset for Characters. */
	#npcView?: SheetView;

	/** Holds the view asked for before the window was in the page. */
	#pendingView?: SheetView;

	override async _onFirstRender(context: any, options: any) {
		await super._onFirstRender(context, options);
		if (this.#pendingView) this.applyNpcView(this.#pendingView);
	}

	/** Gives an NPC's or Follower's window the look and the remembered size of its view. */
	applyNpcView(view: SheetView) {
		this.element.classList.toggle('a5e-sheet--compact', view === 'compact');
		// Waits for the window to be in the page, as Foundry measures its parent to place it.
		if (!this.element.isConnected) {
			this.#pendingView = view;
			return;
		}
		if (this.#npcView === view) return;

		// Centers the window on first opening, as it was placed for another size.
		const place = this.#npcView ? {} : { left: null, top: null };
		this.#npcView = view;
		this.setPosition({
			...place,
			...(loadSize((this.actor as any).type, view) ?? getStartSize(view)),
		} as any);
	}

	override _onPosition(position: any) {
		super._onPosition(position);

		// Skips the sizes of a minimized or detached window, which aren't the player's choice.
		if (!this.#npcView || this.minimized || (this as any).window.windowId) return;
		if (this.element.matches('.minimizing, .maximizing')) return;

		const { width, height } = this.position;
		const start = getStartSize(this.#npcView);
		const key = getSizeKey((this.actor as any).type, this.#npcView);

		// Stores only a resized window, so an untouched one still follows the font size setting.
		if (width === start.width && height === start.height) localStorage.removeItem(key);
		else localStorage.setItem(key, JSON.stringify({ width, height }));
	}

	/** Keeps a compact window as tall as its content after minimizing. */
	override async maximize() {
		const isAutoHeight = this.position.height === 'auto';
		await super.maximize();
		if (isAutoHeight) this.setPosition({ height: 'auto' });
	}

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
		// Keeps Compact from sorting, which would move Objects in and out of containers.
		if (this.element.classList.contains('a5e-sheet--compact')) return undefined;

		const list = (event.target as HTMLElement).closest('.a5e-inventory__list');
		if (!list || item.type !== 'object') return super._onSortItem(event, item);

		const source = this.actor.items.get(item.id);
		const aim = aimDrop(event, this.actor, source);
		if (aim) void applyDrop(this.actor, source, aim);
		return undefined;
	}
}

// ----------------------------------------------
// Helpers
// ----------------------------------------------
function getSizeKey(type: string, view: SheetView): string {
	return `a5e.${type}SheetSize.${game.user?.id}.${view}`;
}

function loadSize(type: string, view: SheetView): Size | null {
	try {
		const stored = JSON.parse(localStorage.getItem(getSizeKey(type, view)) ?? 'null');
		const { width, height } = stored ?? {};
		const isSize = Number.isFinite(width) && (height === 'auto' || Number.isFinite(height));

		return isSize ? { width, height } : null;
	} catch {
		return null;
	}
}

/** Gets a view's size before the player resizes it, which grows with Foundry's font size. */
function getStartSize(view: SheetView): Size {
	const fontScale = (game.settings.get('core', 'uiConfig') as any)?.fontScale ?? 5;
	const scale = Math.max(fontScale / 5, 1);

	if (view === 'compact') return { width: 420 * scale, height: 'auto' };
	return { width: 795 * scale, height: 706 };
}

// ----------------------------------------------
// Types
// ----------------------------------------------
type Size = { width: number; height: number | 'auto' };

// ----------------------------------------------
// Exports
// ----------------------------------------------
export default CharacterSheet;
