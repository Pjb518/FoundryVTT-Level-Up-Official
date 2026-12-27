/*
 * The rules of the spell list: a spell's state, its book, the level groups and the prepared count.
 * Imports nothing, so these can run outside Foundry.
 */

/** Matches `CONFIG.A5E.PREPARED_STATES`. */
const PREPARED = { unprepared: 0, prepared: 1, always: 2 };

const SPELL_STATES: SpellState[] = ['unprepared', 'prepared', 'always', 'innate'];

/** Innate counts only while the spell is always prepared, since the old sheet can change that. */
function getSpellState(spell: any): SpellState {
	const { prepared, innate } = spell.system;

	if (Number(prepared) === PREPARED.always) return innate ? 'innate' : 'always';
	return Number(prepared) === PREPARED.prepared ? 'prepared' : 'unprepared';
}

function getStateUpdate(state: SpellState) {
	return {
		'system.prepared': state === 'innate' ? PREPARED.always : PREPARED[state],
		'system.innate': state === 'innate',
	};
}

/** Gets the book a spell is shown in, or null without a valid one. The only book takes them all. */
function getBookOfSpell(spell: any, bookIds: string[]): string | null {
	if (bookIds.length === 1) return bookIds[0];
	return bookIds.includes(spell.system.spellBook) ? spell.system.spellBook : null;
}

function getSpellsInBook(spells: any[], bookIds: string[], open: string): any[] {
	if (open === 'all') return spells;
	return spells.filter((spell) => getBookOfSpell(spell, bookIds) === open);
}

/** Gets the open tab, a book's id or "all". */
function getOpenBook(bookIds: string[], { showAll, currentId, defaultId }: OpenBookState): string {
	if (bookIds.length < 2) return bookIds[0] ?? 'all';
	if (showAll) return 'all';

	const known = [currentId, defaultId].find((id) => id && bookIds.includes(id));
	return known ?? bookIds[0];
}

/** Groups spells by level, cantrips first. An empty level needs slots, or every level to show. */
function getSpellGroups(spells: any[], { slotLevels, everyLevel }: GroupOptions): SpellGroup[] {
	return Array.from({ length: 10 }, (_, level) => ({
		level,
		spells: spells.filter((spell) => spell.system.level === level).sort((a, b) => a.sort - b.sort),
	})).filter((group) => everyLevel || group.spells.length || slotLevels.includes(group.level));
}

/**
 * Counts the prepared spells of a book, or of all, against the maximum.
 *
 * Books without a maximum of their own share the actor's. A maximum of 0 is no maximum.
 */
function getPreparedTally(
	spells: any[],
	books: BookMaximum[],
	actorMax: number,
	open: string,
): PreparedTally {
	const bookIds = books.map((book) => book.id);
	const counted = spells.filter(
		(spell) => spell.system.level > 0 && getSpellState(spell) === 'prepared',
	);
	const countIn = (id: string) => getSpellsInBook(counted, bookIds, id).length;
	const isOver = (count: number, max: number) => max > 0 && count > max;

	if (open !== 'all') {
		const count = countIn(open);
		const max = books.find((book) => book.id === open)?.maxPrepared || actorMax;

		return { count, max, over: isOver(count, max) };
	}

	const own = books.filter((book) => book.maxPrepared);
	const ownTotal = own.reduce((total, book) => total + book.maxPrepared, 0);
	const sharedCount = counted.length - own.reduce((total, book) => total + countIn(book.id), 0);
	const shares = !books.length || own.length < books.length;
	const sharedMax = shares ? actorMax : 0;

	return {
		count: counted.length,
		// One unlimited pool leaves the total without a limit.
		max: shares && !actorMax ? 0 : ownTotal + sharedMax,
		over:
			own.some((book) => isOver(countIn(book.id), book.maxPrepared)) ||
			isOver(sharedCount, sharedMax),
	};
}

// ----------------------------------------------
// Types
// ----------------------------------------------
type SpellState = 'unprepared' | 'prepared' | 'always' | 'innate';

interface OpenBookState {
	showAll?: boolean;
	currentId?: string | null;
	defaultId?: string | null;
}

interface GroupOptions {
	slotLevels: number[];
	everyLevel?: boolean;
}

interface SpellGroup {
	level: number;
	spells: any[];
}

interface BookMaximum {
	id: string;
	/** 0 to use the actor's. */
	maxPrepared: number;
}

interface PreparedTally {
	count: number;
	max: number;
	over: boolean;
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export {
	getBookOfSpell,
	getOpenBook,
	getPreparedTally,
	getSpellGroups,
	getSpellState,
	getSpellsInBook,
	getStateUpdate,
	SPELL_STATES,
	type SpellGroup,
	type SpellState,
};
