/** Searches, filters and sorts the rows of a sheet's list pages. */

/** Builds a group's filter options from keys and their label keys. */
function toOptions(group: string, entries: [string, string][]) {
	return entries.map(([value, label]) => ({ key: `${group}:${value}`, label: _loc(label) }));
}

function getCostFilter(
	entries: [string, string][] = Object.entries(CONFIG.A5E.abilityActivationTypes),
): FilterGroup {
	return {
		id: 'cost',
		label: _loc('A5E.listTools.actionCost'),
		options: toOptions('cost', entries),
	};
}

/** Moves a filter from off to "show only", then to "hide", then off again. */
function cycleFilter(choice: FilterChoice | undefined): FilterChoice | undefined {
	if (!choice) return 'show';
	return choice === 'show' ? 'hide' : undefined;
}

/** Counts the chosen filters among those on offer. */
function countFilters(groups: FilterGroup[], choices: FilterChoices): number {
	return groups.flatMap((group) => group.options).filter((option) => choices[option.key]).length;
}

/**
 * Builds the test for the search text and the filters.
 *
 * Any match counts within a group, every group with a "show only" must match, and "hide" always wins.
 * A choice that isn't on offer counts for nothing.
 */
function createMatcher({ groups, choices, search, getName, getTags }: MatcherOptions): Matcher {
	const term = search.trim().toLocaleLowerCase();
	const keys = groups.map((group) => group.options.map((option) => option.key));
	const wanted = keys
		.map((group) => group.filter((key) => choices[key] === 'show'))
		.filter((group) => group.length);
	const skipped = new Set(keys.flat().filter((key) => choices[key] === 'hide'));

	const hides = (item: any) => getTags(item).some((tag) => skipped.has(tag));

	return {
		narrowed: !!(term || wanted.length || skipped.size),
		hides,
		hits(item: any) {
			if (!getName(item).toLocaleLowerCase().includes(term) || hides(item)) return false;

			const tags = new Set(getTags(item));
			return wanted.every((group) => group.some((key) => tags.has(key)));
		},
	};
}

/**
 * Sorts and narrows a list whose items may hold others.
 *
 * An item stays if it matches or holds a match, and one holding a match is opened on its matches.
 */
function narrowList(
	items: any[],
	{ getChildren = () => [], matcher, compare, getCompare }: NarrowOptions,
): NarrowedList {
	const contents = new Map<any, any[]>();
	const opened = new Set<any>();

	function keeps(item: any): boolean {
		const children = [...getChildren(item)].sort(getCompare?.(item) ?? compare);
		const kept = children.filter(keeps);
		contents.set(item, children);

		if (!matcher.narrowed) return true;

		if (kept.length) {
			contents.set(item, kept);
			opened.add(item);
			return true;
		}

		contents.set(
			item,
			children.filter((child) => !matcher.hides(child)),
		);
		return matcher.hits(item);
	}

	return { items: [...items].sort(compare).filter(keeps), contents, opened };
}

/** Lists the sort orders every list offers: the saved order and both directions by name. */
function getNameSorts(): SortOrder[] {
	const byName = (a: any, b: any) => a.name.localeCompare(b.name);

	return [
		{ id: 'mine', label: _loc('A5E.listTools.myOrder'), icon: 'fa-solid fa-grip-lines' },
		{
			id: 'name',
			label: _loc('A5E.listTools.nameAscending'),
			icon: 'fa-solid fa-arrow-down-a-z',
			compare: byName,
		},
		{
			id: 'nameDescending',
			label: _loc('A5E.listTools.nameDescending'),
			icon: 'fa-solid fa-arrow-up-z-a',
			compare: (a, b) => byName(b, a),
		},
	];
}

/** Builds a comparison that falls back to the saved order. */
function getComparison(order?: SortOrder) {
	return (a: any, b: any): number => order?.compare?.(a, b) || a.sort - b.sort;
}

/** Gets the updates that save each list, as sorted, as its items' own order. */
function getKeptOrder(lists: any[][], compare: (a: any, b: any) => number) {
	return lists.flatMap((list) =>
		[...list].sort(compare).map((item, index) => ({
			_id: item.id as string,
			sort: (index + 1) * CONST.SORT_INTEGER_DENSITY,
		})),
	);
}

// ----------------------------------------------
// Types
// ----------------------------------------------
type FilterChoice = 'show' | 'hide';
type FilterChoices = Record<string, FilterChoice | undefined>;

interface FilterGroup {
	id: string;
	label: string;
	/** Keys are unique across all groups of a page. */
	options: { key: string; label: string; count?: number }[];
	/** Starts closed under its heading and has a search box, for a long group. */
	folded?: boolean;
}

interface SortOrder {
	id: string;
	label: string;
	icon: string;
	/** Leaves this out for the saved order. */
	compare?: (a: any, b: any) => number;
}

interface MatcherOptions {
	groups: FilterGroup[];
	choices: FilterChoices;
	search: string;
	getName: (item: any) => string;
	getTags: (item: any) => string[];
}

interface Matcher {
	/** Says whether a search or filter is at work. */
	narrowed: boolean;
	hits: (item: any) => boolean;
	hides: (item: any) => boolean;
}

interface NarrowOptions {
	/** Left out for a list whose items hold no others. */
	getChildren?: (item: any) => any[];
	matcher: Matcher;
	compare: (a: any, b: any) => number;
	/** Gives an item's contents an order of their own. */
	getCompare?: (item: any) => ((a: any, b: any) => number) | undefined;
}

interface NarrowedList {
	items: any[];
	contents: Map<any, any[]>;
	opened: Set<any>;
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export {
	countFilters,
	createMatcher,
	cycleFilter,
	getCostFilter,
	getComparison,
	getKeptOrder,
	getNameSorts,
	narrowList,
	toOptions,
	type FilterChoice,
	type FilterChoices,
	type FilterGroup,
	type SortOrder,
};
