/** Reads an actor's spell books for the spell page and its footer. */
import { actorSheetTempSettings } from '#stores/ActorSheetTempSettingsStore.svelte.ts';

import { getOpenBook } from './getSpellList.ts';

/** Gets plain values, so what reads them redraws when a book changes. */
function getSpellBooks(actor: any): SpellBookEntry[] {
	return [...(actor.reactive.spellBooks?.values() ?? [])].map((book: any) => ({
		id: book._id,
		name: book.name,
		isDefault: !!book.default,
		maxPrepared: book.config.maxPrepared ?? 0,
		config: { ...book.config },
		ability: book.stats.ability,
		dc: book.stats.dc,
		mod: book.stats.mod,
	}));
}

function getOpenSpellBook(actor: any, books: SpellBookEntry[]): string {
	const settings = actorSheetTempSettings[actor.uuid];

	return getOpenBook(
		books.map((book) => book.id),
		{
			showAll: settings?.showAllSpellBooks,
			currentId: settings?.currentSpellBook,
			defaultId: books.find((book) => book.isDefault)?.id,
		},
	);
}

// ----------------------------------------------
// Types
// ----------------------------------------------
interface SpellBookEntry {
	id: string;
	name: string;
	isDefault: boolean;
	maxPrepared: number;
	config: Record<string, any>;
	ability: string;
	dc: number;
	mod: number;
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { getOpenSpellBook, getSpellBooks, type SpellBookEntry };
