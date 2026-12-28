/** Picks what "Find anything" lists for the typed words. */

/**
 * Gets up to eight entries whose names hold the words, best first.
 *
 * Names starting with the words lead, then names with a word starting with them.
 * The words found in texts come last, but always keep up to three places.
 */
function findMatches<T extends Named>(entries: T[], query: string, quotes: T[]): T[] {
	const term = query.trim().toLocaleLowerCase();
	if (!term) return [];

	const named = entries
		.map((entry) => ({ entry, rank: getRank(entry.name.toLocaleLowerCase(), term) }))
		.filter(({ rank }) => rank !== null)
		.sort((a, b) => a.rank! - b.rank!)
		.map(({ entry }) => entry);

	const places = PLACES - Math.min(quotes.length, QUOTE_PLACES);

	return [...named.slice(0, places), ...quotes].slice(0, PLACES);
}

/** Finds every place in a text with these words, with a few words around each. */
function findExcerpts(text: string, query: string): Excerpt[] {
	const term = query.trim().toLocaleLowerCase();
	if (term.length < 3) return [];

	const lower = text.toLocaleLowerCase();
	const excerpts: Excerpt[] = [];

	for (let at = lower.indexOf(term); at >= 0; at = lower.indexOf(term, at + term.length)) {
		const from = at < 16 ? 0 : Math.min(text.indexOf(' ', at - 14) + 1, at);
		const end = at + term.length;

		excerpts.push({
			before: `${from ? '…' : ''}${text.slice(from, at)}`,
			found: text.slice(at, end),
			after: text.slice(end, end + 60),
		});
	}

	return excerpts;
}

/** Says whether an item can be used from the list, or has to be shown on its page. */
function canUseRow({ actionCount, spent, short, low, outOfStock }: RowState): boolean {
	return actionCount === 1 && !spent && !short && !low && !outOfStock;
}

// ----------------------------------------------
// Helpers
// ----------------------------------------------
const PLACES = 8;
const QUOTE_PLACES = 3;

function getRank(name: string, term: string): number | null {
	if (name.startsWith(term)) return 0;
	if (name.includes(` ${term}`)) return 1;

	return name.includes(term) ? 2 : null;
}

// ----------------------------------------------
// Types
// ----------------------------------------------
interface Named {
	name: string;
}

interface Excerpt {
	before: string;
	found: string;
	after: string;
}

interface RowState {
	actionCount: number;
	/** Says whether its uses are gone. */
	spent: boolean;
	/** Marks a spell with too little left to pay for it. */
	short: boolean;
	/** Marks a Maneuver with too little Exertion left. */
	low?: boolean;
	/** Says whether the quantity or ammunition it takes is gone. */
	outOfStock: boolean;
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { canUseRow, type Excerpt, findExcerpts, findMatches };
