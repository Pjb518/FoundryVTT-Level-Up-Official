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

/** Gets where a spell resource's maximum is stored, as NPCs have no Classes to override. */
function getSpellMaxKey(actor: any): 'max' | 'override' {
	return actor.type === 'npc' ? 'max' : 'override';
}

/** Gets the save DC and attack bonus of a book, or the actor's own without one. */
function getSpellStats(actor: any, book?: SpellBookEntry): { dc: number; attack: number } {
	const { abilities, attributes } = actor.reactive.system;
	const mod = book?.mod ?? abilities[attributes.spellcasting || 'int'].check.mod;

	return { dc: book?.dc ?? attributes.spellDC, attack: attributes.prof + mod };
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
export { getOpenSpellBook, getSpellBooks, getSpellMaxKey, getSpellStats, type SpellBookEntry };
