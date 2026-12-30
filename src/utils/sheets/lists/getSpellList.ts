/**
 * Holds the rules of the spell list: state, book, level groups and prepared count.
 *
 * Imports only types, so these can run outside Foundry.
 */

import type { FilterChoices, FilterGroup } from './listTools.ts';

/** Orders the action costs from the quickest, with what takes a turn first. */
const CASTING_TIMES = [
	'action',
	'bonusAction',
	'reaction',
	'legendaryAction',
	'lairAction',
	'objectInteraction',
	'minute',
	'hour',
	'day',
	'special',
	'none',
];

/** Matches `CONFIG.A5E.PREPARED_STATES`. */
const PREPARED = { unprepared: 0, prepared: 1, always: 2 };

const SPELL_STATES: SpellState[] = ['unprepared', 'prepared', 'always', 'innate'];

/** Counts innate only while always prepared, since the old sheet can change that. */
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

/** Gets a book's part of the compact view, where the default book takes the spells without one. */
function getSpellsInPart(spells: any[], books: PartBook[], part: string): any[] {
	if (!books.length) return spells;

	const bookIds = books.map((book) => book.id);
	const fallback = (books.find((book) => book.isDefault) ?? books[0]).id;

	return spells.filter((spell) => (getBookOfSpell(spell, bookIds) ?? fallback) === part);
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
		// Leaves the total without a limit when one pool is unlimited.
		max: shares && !actorMax ? 0 : ownTotal + sharedMax,
		over:
			own.some((book) => isOver(countIn(book.id), book.maxPrepared)) ||
			isOver(sharedCount, sharedMax),
	};
}

/** Says whether a spell shows under the "Prepared" quick switch, which is all that can be cast. */
function isReadySpell(spell: any): boolean {
	return spell.system.level === 0 || getSpellState(spell) !== 'unprepared';
}

/** Says whether a spell's row, or one of its Actions' rows, is left undimmed. */
function isCastable(getRow: (actionId: string | null) => RowState): boolean {
	const isLit = (row: RowState) => !row.short && !row.spent;
	const row = getRow(null);

	return isLit(row) && (!row.actionIds.length || row.actionIds.some((id) => isLit(getRow(id))));
}

/** Gets the filter keys a spell answers to. "atWill" isn't a filter, it says one is worth offering. */
function getSpellTags(spell: any, { castable }: { castable: boolean }): string[] {
	const { level, atWill, ritual, rare, concentration, components, schools } = spell.system;
	const actions: any[] = [...(spell.actions?.values() ?? [])];
	const tags = actions.map((action) => `time:${action.activation?.type || 'none'}`);

	if (castable) tags.push('casting:cast');
	if (atWill || level === 0) tags.push('casting:will');
	if (atWill && level > 0) tags.push('atWill');
	if (concentration || actions.some((action) => action.requiresConcentration)) {
		tags.push('casting:concentration');
	}
	if (ritual) tags.push('casting:ritual');
	if (rare) tags.push('casting:rare');

	for (const [key, has] of Object.entries(components)) if (has) tags.push(`component:${key}`);
	if (schools.primary) tags.push(`primary:${schools.primary}`);
	for (const school of schools.secondary) if (school) tags.push(`secondary:${school}`);

	return [...new Set(tags)];
}

/** Gets the sorting a spell list adds to the usual ones. */
function getSpellComparisons(getSchoolName: (id: string) => string) {
	return {
		/** Sorts by primary school, then name, with spells without a school last. */
		school(a: any, b: any): number {
			const [first, second] = [a, b].map((spell) => getSchoolName(spell.system.schools.primary));
			if (!first || !second) return Number(!first) - Number(!second);

			return first.localeCompare(second) || a.name.localeCompare(b.name);
		},
		time(a: any, b: any): number {
			const [first, second] = [a, b].map(getQuickestTime);

			return first.rank - second.rank || first.cost - second.cost;
		},
		prepared: (a: any, b: any): number => Number(isReadySpell(b)) - Number(isReadySpell(a)),
	};
}

/**
 * Leaves the filters that some spell answers to, with how many do in a counted group.
 *
 * A chosen filter stays, so that it can't apply or lapse unseen.
 */
function getOfferedFilters(
	groups: SpellFilterGroup[],
	tagLists: string[][],
	choices: FilterChoices,
): FilterGroup[] {
	const counts = new Map<string, number>();
	for (const tag of tagLists.flat()) counts.set(tag, (counts.get(tag) ?? 0) + 1);

	return groups.flatMap((group) => {
		const options = group.options
			.filter(({ key, needs = key }) => choices[key] || counts.has(needs))
			.map(({ needs, ...option }) =>
				group.counted ? { ...option, count: counts.get(option.key) ?? 0 } : option,
			);

		return options.length ? [{ ...group, options }] : [];
	});
}

// ----------------------------------------------
// Helpers
// ----------------------------------------------
function getQuickestTime(spell: any): { rank: number; cost: number } {
	const times = [...(spell.actions?.values() ?? [])].map(({ activation }: any) => {
		const rank = CASTING_TIMES.indexOf(activation?.type || 'none');

		return { rank: rank < 0 ? CASTING_TIMES.length : rank, cost: activation?.cost ?? 0 };
	});
	times.sort((a, b) => a.rank - b.rank || a.cost - b.cost);

	// Sorts a spell without Actions after all that have one.
	return times[0] ?? { rank: CASTING_TIMES.length + 1, cost: 0 };
}

// ----------------------------------------------
// Types
// ----------------------------------------------
type SpellState = 'unprepared' | 'prepared' | 'always' | 'innate';

interface PartBook {
	id: string;
	isDefault: boolean;
}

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

/** Holds what a row shows of whether it can be used. */
interface RowState {
	short: boolean;
	spent: boolean;
	actionIds: string[];
}

interface SpellFilterGroup extends FilterGroup {
	/** Says how many spells answer to each filter. */
	counted?: boolean;
	options: (FilterGroup['options'][number] & {
		/** Names a tag that must be on offer in place of the filter's own. */
		needs?: string;
	})[];
}

interface BookMaximum {
	id: string;
	/** Uses 0 for the actor's own. */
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
	CASTING_TIMES,
	getBookOfSpell,
	getOfferedFilters,
	getOpenBook,
	getPreparedTally,
	getSpellComparisons,
	getSpellGroups,
	getSpellState,
	getSpellTags,
	getSpellsInBook,
	getSpellsInPart,
	getStateUpdate,
	isCastable,
	isReadySpell,
	SPELL_STATES,
	type SpellFilterGroup,
	type SpellGroup,
	type SpellState,
};
